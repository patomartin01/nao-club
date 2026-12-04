'use client';

import React, { useState } from 'react';
import { Lock, Shield, Key, X, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Crew } from '@/types';
import { useApp } from '@/context/AppContext';
import confetti from 'canvas-confetti';

interface RoutePrivacyGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  crew: Crew | null;
  proposalTitle?: string;
  onUnlocked: () => void;
}

export const RoutePrivacyGateModal: React.FC<RoutePrivacyGateModalProps> = ({
  isOpen,
  onClose,
  crew,
  proposalTitle,
  onUnlocked
}) => {
  const { joinCrewByCode } = useApp();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !crew) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Por favor introduce la clave de acceso del club.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = joinCrewByCode(code.trim());
    setIsSubmitting(false);

    if (res.success) {
      confetti({ particleCount: 60, spread: 60 });
      onUnlocked();
    } else {
      setError(res.message || 'Clave no válida. Verifica con el organizador de la tribu.');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[250] bg-[#1A1918]/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
      style={{
        paddingTop: 'max(env(safe-area-inset-top, 0px), 16px)',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 16px)'
      }}
    >
      <div 
        className="bg-[#FAF6ED] border border-[#1A1918]/15 rounded-[28px] max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-scaleUp font-sans text-[#1A1918] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-[#F4EEDB] hover:bg-[#1A1918] hover:text-white text-[#1A1918] flex items-center justify-center transition border border-[#1A1918]/10 cursor-pointer shadow-sm"
          title="Cerrar ventana"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Shield Icon & Header */}
        <div className="text-center space-y-2 pt-2">
          <div className="w-14 h-14 rounded-2xl bg-[#E6332A]/10 border border-[#E6332A]/20 text-[#E6332A] flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-7 h-7 stroke-[2.5]" />
          </div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#E6332A] bg-[#E6332A]/10 px-2.5 py-0.5 rounded-md inline-block">
            ACCESO EXCLUSIVO • MOTOCLUB PRIVADO
          </span>
          <h3 className="font-display font-semibold text-2xl text-[#1A1918] leading-tight">
            Ruta Privada de {crew.name}
          </h3>
          <p className="text-xs text-[#1A1918]/70 leading-relaxed font-sans max-w-sm mx-auto">
            {proposalTitle ? (
              <>La propuesta <strong className="text-[#1A1918]">&ldquo;{proposalTitle}&rdquo;</strong> </>
            ) : (
              'Esta propuesta de ruta '
            )}
            ha sido compartida exclusivamente para miembros de este motoclub.
          </p>
        </div>

        {/* Info Box */}
        <div className="p-3.5 bg-[#F4EEDB] border border-[#1A1918]/10 rounded-2xl text-xs space-y-1.5 shadow-sm">
          <div className="flex items-center gap-1.5 font-mono font-bold text-[#1A1918]">
            <Key className="w-3.5 h-3.5 text-[#E06423]" />
            <span>¿Eres miembro de este club?</span>
          </div>
          <p className="text-[#1A1918]/80 text-[11px] leading-relaxed">
            Ingresa la clave de acceso de la tribu para desbloquear el mapa interactivo, la altimetría y votar en la convocatoria.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#1A1918]/70 font-bold mb-1.5">
              Clave de Invitación del Club
            </label>
            <div className="relative">
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setError(null);
                }}
                placeholder="EJ. MOTOMAMI O MAMI-9408"
                autoCapitalize="characters"
                autoFocus
                className="w-full bg-[#FAF6ED] border-2 border-[#1A1918]/20 focus:border-[#E6332A] rounded-xl px-4 py-3 text-sm font-mono font-bold text-[#1A1918] uppercase tracking-wider placeholder-[#1A1918]/40 focus:outline-none transition shadow-sm"
              />
            </div>
            {error && (
              <div className="mt-2 text-xs text-[#E6332A] font-sans font-medium flex items-center gap-1.5 bg-[#E6332A]/10 border border-[#E6332A]/20 p-2.5 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={isSubmitting || !code.trim()}
              className="w-full py-3 px-4 bg-[#E6332A] hover:bg-[#d02c24] disabled:opacity-50 text-white text-xs font-sans font-bold uppercase tracking-wider rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <span>{isSubmitting ? 'Verificando...' : 'Desbloquear Ruta y Unirme al Club'}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>

            {crew.whatsappGroupUrl && (
              <a
                href={crew.whatsappGroupUrl.startsWith('http') ? crew.whatsappGroupUrl : `https://${crew.whatsappGroupUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] border border-[#25D366]/30 text-xs font-sans font-semibold rounded-xl transition flex items-center justify-center gap-2"
              >
                <span>Pedir clave en el grupo de WhatsApp</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-xs text-[#1A1918]/60 hover:text-[#1A1918] font-sans font-semibold text-center transition"
            >
              Cancelar e ir a Inicio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
