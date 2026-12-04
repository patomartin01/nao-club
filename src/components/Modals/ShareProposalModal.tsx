'use client';

import React, { useState } from 'react';
import { Share2, Copy, Check, X, Shield, ExternalLink, MessageCircle } from 'lucide-react';
import { RouteProposal, Crew, Rodada } from '@/types';
import confetti from 'canvas-confetti';

interface ShareProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  proposal: RouteProposal | null;
  tribu: Crew | null;
  rodada?: Rodada | null;
}

export const ShareProposalModal: React.FC<ShareProposalModalProps> = ({
  isOpen,
  onClose,
  proposal,
  tribu,
  rodada
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen || !proposal || !tribu) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://nao-club-three.vercel.app';
  const rodadaId = proposal.rodadaId || rodada?.id || '';
  const shareUrl = `${currentOrigin}/?tab=tribus&tribu=${encodeURIComponent(tribu.id)}&rodada=${encodeURIComponent(rodadaId)}&propuesta=${encodeURIComponent(proposal.id)}`;

  const asphalt = proposal.asphaltPercentage || (proposal.offroadPercentage ? 100 - proposal.offroadPercentage : 85);
  const offroad = proposal.offroadPercentage || 15;

  const shareText = `🏍️ *PROPUESTA DE RUTA: ${proposal.title.toUpperCase()}*
📍 *Destino:* ${proposal.destination}
📏 *Distancia:* ${proposal.totalKm} km (${asphalt}% Asfalto / ${offroad}% Terracería)
⏱️ *Duración est.:* ${proposal.estimatedHours || '4h'}
👤 *Propuesta por:* ${proposal.proposedByName}
🏁 *Motoclub:* ${tribu.name}

🗺️ *Vota y revisa el mapa interactivo en NAO:*
${shareUrl}

🔒 *Nota:* Acceso exclusivo para miembros de ${tribu.name}.`;

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      confetti({ particleCount: 25, spread: 50 });
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleWhatsAppGeneral = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleWhatsAppGroup = () => {
    if (!tribu.whatsappGroupUrl) {
      handleWhatsAppGeneral();
      return;
    }
    // Copiar el texto para que el usuario pueda pegarlo fácilmente en el grupo
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    const targetUrl = tribu.whatsappGroupUrl.startsWith('http') 
      ? tribu.whatsappGroupUrl 
      : `https://${tribu.whatsappGroupUrl}`;
    if (typeof window !== 'undefined') {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Ruta: ${proposal.title}`,
          text: shareText,
          url: shareUrl
        });
      } catch {}
    } else {
      handleCopy();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[220] bg-[#1A1918]/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      style={{
        paddingTop: 'max(env(safe-area-inset-top, 0px), 16px)',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 16px)'
      }}
      onClick={onClose}
    >
      <div 
        className="bg-[#FAF6ED] border border-[#1A1918]/15 rounded-[28px] max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 animate-scaleUp font-sans text-[#1A1918] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#1A1918]/10 pb-3 gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#E6332A] bg-[#E6332A]/10 px-2 py-0.5 rounded-md inline-block">
              COMPARTIR CON TU GRUPO
            </span>
            <h3 className="font-display font-semibold text-xl text-[#1A1918] mt-1 leading-snug">
              {proposal.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F4EEDB] hover:bg-[#1A1918] hover:text-white text-[#1A1918] flex items-center justify-center transition border border-[#1A1918]/10 cursor-pointer shadow-sm shrink-0"
            title="Cerrar"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Route Snapshot Card */}
        <div className="p-3.5 bg-[#F4EEDB] border border-[#1A1918]/10 rounded-2xl text-xs space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-mono font-bold">
            <span className="text-[#1A1918] truncate">📍 {proposal.destination}</span>
            <span className="text-[#E6332A] shrink-0">{proposal.totalKm} KM</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#1A1918]/70 flex-wrap">
            <span className="bg-[#FAF6ED] px-2 py-0.5 rounded border border-[#1A1918]/10 text-[#1A1918] font-bold">
              {asphalt}% Asfalto
            </span>
            <span className="bg-[#FAF6ED] px-2 py-0.5 rounded border border-[#1A1918]/10 text-[#E06423] font-bold">
              {offroad}% Terracería
            </span>
            <span>• Por {proposal.proposedByName}</span>
          </div>
        </div>

        {/* Privacy Note Badge */}
        <div className="flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-200/80 rounded-xl text-amber-900 text-xs">
          <Shield className="w-4 h-4 shrink-0 text-[#E06423]" />
          <p className="text-[11px] leading-tight font-medium">
            <strong>Ruta protegida:</strong> Si alguien de fuera abre el enlace, la app le pedirá la clave de {tribu.name} para poder acceder.
          </p>
        </div>

        {/* Sharing Actions */}
        <div className="space-y-2.5 pt-1">
          {/* Primary: WhatsApp Group Button */}
          {tribu.whatsappGroupUrl ? (
            <button
              type="button"
              onClick={handleWhatsAppGroup}
              className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-sans font-bold uppercase tracking-wider rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <MessageCircle className="w-4 h-4 fill-current stroke-none" />
              <span>Enviar al Grupo de WhatsApp de {tribu.name}</span>
            </button>
          ) : null}

          {/* WhatsApp General Share */}
          <button
            type="button"
            onClick={handleWhatsAppGeneral}
            className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-sans font-bold uppercase tracking-wider rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
          >
            <MessageCircle className="w-4 h-4 fill-current stroke-none" />
            <span>Compartir por WhatsApp (Cualquier chat)</span>
          </button>

          {/* Copy link */}
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 bg-[#FAF6ED] border border-[#1A1918]/15 rounded-xl px-3 py-2 text-xs font-mono text-[#1A1918]/80 select-all focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2 bg-[#F4EEDB] hover:bg-[#1A1918] hover:text-white border border-[#1A1918]/15 rounded-xl text-xs font-sans font-bold transition flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>

          {/* Native Share on mobile */}
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full py-2.5 px-3 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/15 rounded-xl text-xs font-sans font-semibold transition flex items-center justify-center gap-2"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Otras aplicaciones (AirDrop, Mensajes...)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
