"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import type { Plot } from "@/lib/supabase/types";

const GRID_SIZE = 12;

// Growth level → color mapping (ethereal garden palette)
function getPlotColor(growthLevel: number): string {
  if (growthLevel >= 100) return "rgb(52, 211, 153)"; // emerald-400
  if (growthLevel >= 80) return "rgb(110, 231, 183)"; // emerald-300
  if (growthLevel >= 60) return "rgb(74, 222, 128)"; // green-400
  if (growthLevel >= 40) return "rgb(134, 239, 172)"; // green-300
  if (growthLevel >= 20) return "rgb(167, 243, 208)"; // emerald-200
  return "rgb(209, 250, 229)"; // emerald-100
}

function getGlowIntensity(growthLevel: number): number {
  return Math.min(growthLevel / 100, 1);
}

function getPlotEmoji(growthLevel: number): string {
  if (growthLevel >= 100) return "🌳";
  if (growthLevel >= 80) return "🌿";
  if (growthLevel >= 60) return "🌱";
  if (growthLevel >= 40) return "🌾";
  if (growthLevel >= 20) return "🪴";
  return "🌰";
}

// Map plant_type text → emoji for display
function plantTypeToEmoji(plantType: string | null, growthLevel: number): string {
  if (!plantType) return getPlotEmoji(growthLevel);
  const map: Record<string, string> = {
    seed: "🌰",
    sprout: "🌱",
    sapling: "🪴",
    bush: "🌾",
    tree: "🌿",
    "full_tree": "🌳",
  };
  return map[plantType] ?? plantType;
}

// Growth level → plant_type text for DB storage
function getPlantType(growthLevel: number): string {
  if (growthLevel >= 100) return "full_tree";
  if (growthLevel >= 80) return "tree";
  if (growthLevel >= 60) return "bush";
  if (growthLevel >= 40) return "sapling";
  if (growthLevel >= 20) return "sprout";
  return "seed";
}

interface PlotCellProps {
  x: number;
  y: number;
  plot: Plot | null;
  onClick: (x: number, y: number, plot: Plot | null) => void;
  isOwnPlot: boolean;
}

function PlotCell({ x, y, plot, onClick, isOwnPlot }: PlotCellProps) {
  const color = plot ? getPlotColor(plot.growth_level ?? 0) : "transparent";
  const glow = plot ? getGlowIntensity(plot.growth_level ?? 0) : 0;

  return (
    <motion.button
      onClick={() => onClick(x, y, plot)}
      className="relative aspect-square rounded-full flex items-center justify-center cursor-pointer group focus:outline-none"
      whileHover={{ scale: 1.15 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      {/* Background circle */}
      <motion.div
        className="absolute inset-1 rounded-full transition-all duration-500"
        style={{
          background: plot
            ? `radial-gradient(circle, ${color}40, ${color}10)`
            : "rgba(255, 255, 255, 0.02)",
          border: plot
            ? `1px solid ${color}30`
            : "1px solid rgba(255, 255, 255, 0.04)",
          boxShadow: plot
            ? `0 0 ${20 * glow}px ${color}20, inset 0 0 ${10 * glow}px ${color}10`
            : "none",
        }}
        animate={
          plot
            ? {
                scale: [1, 1.05, 1],
                opacity: [0.8, 1, 0.8],
              }
            : {}
        }
        transition={{
          duration: 3 + Math.random() * 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Content */}
      {plot ? (
        <motion.span
          className="relative z-10 text-sm md:text-base select-none"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200 }}
        >
          {plantTypeToEmoji(plot.plant_type, plot.growth_level)}
        </motion.span>
      ) : (
        <motion.div
          className="relative z-10 w-2 h-2 rounded-full bg-white/[0.03] group-hover:bg-emerald-400/20 transition-colors duration-300"
          whileHover={{
            boxShadow: "0 0 12px rgba(52, 211, 153, 0.3)",
          }}
        />
      )}

      {/* Hover tooltip */}
      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
        <div className="bg-black/80 backdrop-blur-sm rounded-md px-2 py-1 text-[10px] text-white/60 whitespace-nowrap border border-white/[0.06]">
          {plot
            ? isOwnPlot
              ? `Your plot (lvl ${plot.growth_level})`
              : `Someone's plot — tap to water 💧`
            : `Claim this spot (${x}, ${y})`}
        </div>
      </div>

      {/* Water ripple effect for own plots */}
      {isOwnPlot && (
        <motion.div
          className="absolute inset-0 rounded-full border border-emerald-400/20"
          animate={{ scale: [1, 1.3], opacity: [0.3, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
        />
      )}
    </motion.button>
  );
}

export default function GardenGrid() {
  const { user } = useAuth();
  const [plots, setPlots] = useState<Plot[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<string | null>(null);

  // Fetch plots
  const fetchPlots = useCallback(async () => {
    const { data, error } = await supabase.from("plots").select("*");
    if (error) {
      console.error("Error fetching plots:", error);
    } else {
      setPlots(data as Plot[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPlots();
  }, [fetchPlots]);

  // Supabase Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("plots-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "plots" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setPlots((prev) => [...prev, payload.new as Plot]);
          } else if (payload.eventType === "UPDATE") {
            setPlots((prev) =>
              prev.map((p) =>
                p.id === (payload.new as Plot).id ? (payload.new as Plot) : p
              )
            );
          } else if (payload.eventType === "DELETE") {
            setPlots((prev) =>
              prev.filter((p) => p.id !== (payload.old as Plot).id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 2500);
  };

  const handlePlotClick = async (x: number, y: number, plot: Plot | null) => {
    if (!user) return;

    if (!plot) {
      // Claim the empty spot
      const { data, error } = await supabase.from("plots").insert({
        x_coord: x,
        y_coord: y,
        owner_id: user.id,
        color: "#ffffff",
        growth_level: 0,
        plant_type: "seed",
      }).select().single();
      if (error) {
        console.error("Error claiming plot:", error);
        showNotification(`Error: ${error.message}`);
      } else if (data) {
        // Optimistic: add to local state immediately
        setPlots((prev) => [...prev, data as Plot]);
        showNotification("You planted a seed! 🌱");
      }
    } else if (plot.owner_id !== user.id) {
      // Water someone else's plot
      const newGrowth = Math.min(plot.growth_level + 10, 100);
      const newPlantType = getPlantType(newGrowth);
      const newColor = getPlotColor(newGrowth);

      const { error: updateError } = await supabase
        .from("plots")
        .update({
          growth_level: newGrowth,
          plant_type: newPlantType,
          color: newColor,
          last_watered: new Date().toISOString(),
        })
        .eq("id", plot.id);

      if (updateError) {
        console.error("Error watering plot:", updateError);
        showNotification(`Error: ${updateError.message}`);
        return;
      }

      // Optimistic: update local state immediately
      setPlots((prev) =>
        prev.map((p) =>
          p.id === plot.id
            ? { ...p, growth_level: newGrowth, plant_type: newPlantType, color: newColor, last_watered: new Date().toISOString() }
            : p
        )
      );

      // Record the watering
      await supabase.from("waterings").insert({
        plot_id: plot.id,
        waterer_id: user.id,
      });

      showNotification(`You watered someone's plant! 💧`);
    } else {
      // Own plot — show info
      showNotification(`Your plant is at level ${plot.growth_level} 🌿`);
    }
  };

  // Build grid lookup
  const plotMap = new Map<string, Plot>();
  plots.forEach((p) => plotMap.set(`${p.x_coord},${p.y_coord}`, p));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <motion.div
          className="w-8 h-8 rounded-full border-2 border-emerald-400/30 border-t-emerald-400"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute -top-12 left-1/2 -translate-x-1/2 z-30"
          >
            <div className="bg-black/60 backdrop-blur-md border border-white/[0.08] rounded-full px-4 py-2 text-sm text-white/80 whitespace-nowrap">
              {notification}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid */}
      <div
        className="grid gap-1 md:gap-2 max-w-lg mx-auto"
        style={{
          gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
        }}
      >
        {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => {
          const x = i % GRID_SIZE;
          const y = Math.floor(i / GRID_SIZE);
          const plot = plotMap.get(`${x},${y}`) || null;
          const isOwnPlot = plot?.owner_id === user?.id;

          return (
            <PlotCell
              key={`${x}-${y}`}
              x={x}
              y={y}
              plot={plot}
              onClick={handlePlotClick}
              isOwnPlot={isOwnPlot}
            />
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-8 flex items-center justify-center gap-4 text-[10px] text-white/30">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-white/[0.04] border border-white/[0.06]" />
          Empty
        </span>
        <span className="flex items-center gap-1">🌰 Seed</span>
        <span className="flex items-center gap-1">🌱 Sprout</span>
        <span className="flex items-center gap-1">🌿 Growing</span>
        <span className="flex items-center gap-1">🌳 Full</span>
      </div>
    </div>
  );
}
