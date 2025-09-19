import React from 'react'
import { motion } from 'framer-motion'

export default function ProgressButton({ progress, onClick, disabled }) {
  const working = progress !== null
  return (
    <button
      onClick={onClick}
      disabled={disabled || working}
      className={`relative overflow-hidden rounded-2xl px-5 py-3 font-semibold shadow-soft transition ${working ? 'bg-slate-800 text-slate-200' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
    >
      <span className="relative z-10">{working ? `${progress}%` : 'Sắp xếp PDF'}</span>
      {working && (
        <motion.span
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className="absolute left-0 top-0 bottom-0 bg-indigo-600"
          style={{ opacity: 0.35 }}
        />
      )}
    </button>
  )
}
