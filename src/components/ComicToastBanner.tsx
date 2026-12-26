import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ComicToast } from '../types/game';

interface ComicToastBannerProps {
  toast: ComicToast | null;
}

export const ComicToastBanner: React.FC<ComicToastBannerProps> = ({ toast }) => {
  const toneStyles =
    toast?.tone === 'error'
      ? 'bg-[#dc143c] text-white'
      : toast?.tone === 'win'
        ? 'bg-[#39ff14] text-[#07040d]'
        : toast?.tone === 'admin'
          ? 'bg-gradient-to-r from-[#39ff14] to-[#a855f7] text-[#07040d]'
          : 'bg-[#5b2a86] text-[#f5d76e]';

  const tailBg =
    toast?.tone === 'error'
      ? 'bg-[#dc143c]'
      : toast?.tone === 'win'
        ? 'bg-[#39ff14]'
        : toast?.tone === 'admin'
          ? 'bg-[#a855f7]'
          : 'bg-[#5b2a86]';

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-20 z-[170] flex justify-end md:top-16"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, scale: 0.7, rotate: 6, y: -10 }}
            animate={{ opacity: 1, scale: 1, rotate: -2, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className={`relative rounded-2xl border-[3px] border-[#07040d] px-4 py-2 font-comic text-lg tracking-wider shadow-[4px_4px_0_#07040d] sm:text-xl ${toneStyles}`}
          >
            {toast.text}
            {/* Speech bubble tail */}
            <span
              aria-hidden="true"
              className={`absolute -bottom-2 right-5 h-3.5 w-3.5 rotate-45 border-b-[3px] border-r-[3px] border-[#07040d] ${tailBg}`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
