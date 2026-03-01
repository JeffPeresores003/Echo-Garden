"use client";

import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import AuthModal from "@/components/AuthModal";
import GardenGrid from "@/components/GardenGrid";
import Header from "@/components/Header";
import { motion } from "framer-motion";

export default function Home() {
  const { user, loading } = useAuth();

  // Clear error hash params from URL (e.g. expired magic links)
  useEffect(() => {
    if (window.location.hash && window.location.hash.includes("error")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div
          className="w-10 h-10 rounded-full border-2 border-emerald-400/30 border-t-emerald-400"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>
    );
  }

  if (!user) {
    return <AuthModal />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-center mb-10"
        >
          <h2 className="text-2xl md:text-3xl font-light text-white/80 tracking-tight">
            The Garden
          </h2>
          <p className="text-sm text-white/30 mt-2 max-w-md mx-auto font-light">
            Click an empty spot to plant a seed. Tap someone else&apos;s plant
            to water it and help it grow.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="w-full max-w-lg"
        >
          <GardenGrid />
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-[10px] text-white/15 mt-12 text-center"
        >
          a communal ecosystem — plant, water, grow together 🌿
        </motion.p>
      </main>
    </div>
  );
}
