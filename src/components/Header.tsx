"use client";

import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";

export default function Header() {
  const { user, signOut } = useAuth();

  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex items-center justify-between px-6 py-4 border-b border-white/[0.04]"
    >
      <div className="flex items-center gap-3">
        <span className="text-xl">🌱</span>
        <h1 className="text-lg font-light text-white/80 tracking-tight">
          Echo Garden
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-xs text-white/30 hidden sm:block">
          {user?.email}
        </span>
        <button
          onClick={signOut}
          className="text-xs text-white/30 hover:text-white/60 transition-colors duration-300 border border-white/[0.06] hover:border-white/[0.12] rounded-full px-3 py-1.5"
        >
          Sign out
        </button>
      </div>
    </motion.header>
  );
}
