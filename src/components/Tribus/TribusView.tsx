'use client';

import React, { useState, useEffect } from 'react';
import { useApp, isDeprecatedCrew } from '../../context/AppContext';
import { 
  Users, 
  Calendar, 
  Plus, 
  Key, 
  MapPin, 
  Clock, 
  Check, 
  Copy,
  ChevronRight, 
  ArrowLeft,
  Navigation,
  Compass,
  CheckCircle2,
  X,
  ExternalLink,
  Shield,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Send,
  Search,
  Sparkles,
  Share2,
  Bell,
  Pencil,
  Mountain,
  UserPlus,
  ChevronDown,
  Camera,
  Upload,
  Image as ImageIcon,
  Vote,
  AlertCircle,
  HelpCircle,
  XCircle,
  Bike,
  Play,
  Download,
  Map,
  Trash2,
  LogOut
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { buildOrderedGoogleMapsUrl } from '../../utils/googleMaps';
import { RouteProposal, Rodada, Crew } from '../../types';
import { PlanCardModal } from './PlanCardModal';
import { StepByStepRodadaModal } from './StepByStepRodadaModal';
import { RouteTacticalMapCard } from '../Routes/RouteTacticalMapCard';
import { ShareProposalModal } from '../Modals/ShareProposalModal';
import { RoutePrivacyGateModal } from '../Modals/RoutePrivacyGateModal';

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.275-.1-.475-.15-.675.15-.2.301-.775.978-.95 1.179-.175.2-.351.226-.651.076-.3-.15-1.268-.467-2.416-1.491-.893-.797-1.496-1.782-1.672-2.082-.175-.3-.019-.462.131-.611.136-.134.301-.351.451-.526.15-.175.2-.3.301-.501.1-.2.05-.375-.025-.526-.075-.15-.676-1.63-.926-2.232-.243-.587-.49-.507-.675-.516-.175-.01-.376-.01-.576-.01-.2 0-.526.075-.802.375-.275.3-1.052 1.028-1.052 2.508 0 1.479 1.077 2.908 1.228 3.109.15.2 2.12 3.237 5.136 4.54.717.311 1.277.496 1.714.635.72.229 1.376.197 1.895.12.578-.087 1.78-.727 2.03-1.43.25-.702.25-1.303.175-1.43-.075-.126-.275-.201-.576-.351z"/>
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 1.826.49 3.538 1.344 5.013L2.05 21.95a.75.75 0 00.923.923l4.937-1.294A9.954 9.954 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zM3.5 12c0-4.694 3.806-8.5 8.5-8.5s8.5 3.806 8.5 8.5-3.806 8.5-8.5 8.5a8.46 8.46 0 01-4.48-1.278.75.75 0 00-.512-.116l-3.376.885.885-3.376a.75.75 0 00-.116-.512A8.46 8.46 0 013.5 12z"/>
  </svg>
);

const RoadIcon: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M4 19L8 5h8l4 14" />
    <line x1="12" y1="8" x2="12" y2="10" />
    <line x1="12" y1="14" x2="12" y2="16" />
  </svg>
);

interface TribusViewProps {
  onOpenCreateCrew: () => void;
  onOpenJoinCrew: () => void;
  onOpenCreateRodada: () => void;
  onOpenProposeRoute?: () => void;
  onOpenRecordRoute?: () => void;
}

const compressCoverImage = (dataUrl: string, maxWidth = 1200, quality = 0.8): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};

export const TribusView: React.FC<TribusViewProps> = ({
  onOpenCreateCrew,
  onOpenJoinCrew,
  onOpenCreateRodada,
  onOpenRecordRoute,
}) => {
  const { 
    crews, 
    currentCrew,
    setCurrentCrew,
    updateCrew,
    deleteCrew,
    leaveCrew,
    addCrewMember,
    rodadas, 
    currentRodada,
    setCurrentRodada,
    createRodada,
    updateRodada,
    deleteRodada,
    routeProposals,
    proposeRoute,
    updateRouteProposal,
    deleteRouteProposal,
    voteRoute,
    downvoteRoute,
    addRouteComment,
    lockWinningRoute,
    unlockWinningRoute,
    completeRodada,
    reopenRodada,
    archiveRouteProposal,
    unarchiveRouteProposal,
    rsvpRodada,
    userBikes,
    motorcycles,
    currentUser,
    users,
    activities,
    openPilotProfileById,
    joinCrewByCode
  } = useApp();

  // Helper to format date cleanly as "31 Oct 26", "20 Nov 26", or "31 Oct - 02 Nov 26"
  const formatHumanDate = (dateStr: string, endDateStr?: string, includeYear: boolean = true): string => {
    if (!dateStr) return '';
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    
    const parsePart = (str: string) => {
      const parts = str.split('-');
      if (parts.length === 3) {
        const year = parts[0].slice(-2);
        const day = parts[2].padStart(2, '0');
        const monthIdx = parseInt(parts[1], 10) - 1;
        return { day, month: months[monthIdx] || parts[1], year };
      }
      return null;
    };

    const start = parsePart(dateStr);
    if (!start) return dateStr;

    const yrSuffix = includeYear ? ` ${start.year}` : '';

    if (endDateStr) {
      const end = parsePart(endDateStr);
      if (end) {
        if (start.month === end.month) {
          if (start.day === end.day) return `${start.day} ${start.month}${yrSuffix}`;
          return `${start.day} - ${end.day} ${start.month}${yrSuffix}`;
        }
        return `${start.day} ${start.month} - ${end.day} ${end.month}${yrSuffix}`;
      }
    }

    return `${start.day} ${start.month}${yrSuffix}`;
  };

  const formatDayOnly = (dateStr: string, endDateStr?: string): string => {
    if (!dateStr) return '';
    const parseDay = (s: string) => {
      const p = s.split('-');
      return p.length === 3 ? parseInt(p[2], 10) : s;
    };
    const startDay = parseDay(dateStr);
    if (endDateStr) {
      const endDay = parseDay(endDateStr);
      if (startDay !== endDay) {
        return `${startDay}-${endDay}`;
      }
    }
    return `${startDay}`;
  };

  const formatMonthOnly = (dateStr: string): string => {
    if (!dateStr) return '';
    const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const mIdx = parseInt(parts[1], 10) - 1;
      return months[mIdx] || parts[1];
    }
    return '';
  };

  // Selected Tribu inside this view (null = Directorio de Mis Tribus)
  const [selectedTribuId, setSelectedTribuId] = useState<string | null>(null);
  const [activeTribuTab, setActiveTribuTab] = useState<'proximas' | 'pilotos' | 'historial'>('proximas');
  
  // Selected Rodada / Convocatoria Date inside the Tribu
  const [selectedRodadaId, setSelectedRodadaId] = useState<string | null>(null);

  // Simulated notification toast for sending alert to group pilots' phones
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const [showWhatsappMissingNotice, setShowWhatsappMissingNotice] = useState<boolean>(false);
  const [copiedCrewShare, setCopiedCrewShare] = useState<boolean>(false);

  // Search query for Tribus directory
  const [searchTribuQuery, setSearchTribuQuery] = useState('');
  const [copiedCodeCrewId, setCopiedCodeCrewId] = useState<string | null>(null);

  // Search for Pilots tab
  const [pilotSearchQuery, setPilotSearchQuery] = useState('');

  // Selected Route Option Detail Modal (Airbnb style detail view)
  const [detailProposalId, setDetailProposalId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');

  // Detailed Plan Card Modal state (tarjetita del plan)
  const [showPlanCardModal, setShowPlanCardModal] = useState<boolean>(false);
  const [selectedConfirmedRodadaForPlan, setSelectedConfirmedRodadaForPlan] = useState<Rodada | null>(null);
  
  // Tactical RSVP Dropdown popover state
  const [rsvpDropdownOpenRodadaId, setRsvpDropdownOpenRodadaId] = useState<string | null>(null);

  // Interactive Route Proposal Modal state (multistop Google Maps route planner)
  const [showInteractiveProposeModal, setShowInteractiveProposeModal] = useState<boolean>(false);
  const [showConvokeModal, setShowConvokeModal] = useState<boolean>(false);
  const [editingProposal, setEditingProposal] = useState<RouteProposal | null>(null);
  const [editingRodada, setEditingRodada] = useState<Rodada | null>(null);

  // Quick propose modal state
  const [showProposeModal, setShowProposeModal] = useState<boolean>(false);
  const [showAddPilotModal, setShowAddPilotModal] = useState<boolean>(false);
  const [propTitle, setPropTitle] = useState('');
  const [propDestination, setPropDestination] = useState('');
  const [propState, setPropState] = useState('Estado de México');
  const [propKm, setPropKm] = useState('140');
  const [propOffroad, setPropOffroad] = useState('45');
  const [propMeetingTime, setPropMeetingTime] = useState('08:00 AM');
  const [propMeetingPoint, setPropMeetingPoint] = useState('Gasolinera Interlomas');
  const [propPlan, setPropPlan] = useState('');

  // Share proposal & Route Privacy Gate states
  const [sharingProposal, setSharingProposal] = useState<RouteProposal | null>(null);
  const [privacyGateCrew, setPrivacyGateCrew] = useState<Crew | null>(null);
  const [privacyGateProposalId, setPrivacyGateProposalId] = useState<string | null>(null);

  // Handle URL invite link query params: ?tab=tribus&tribu=XYZ&code=ABC&rodada=GHI&propuesta=DEF
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const codeParam = urlParams.get('code');
      const tribuParam = urlParams.get('tribu');
      const rodadaParam = urlParams.get('rodada');
      const propuestaParam = urlParams.get('propuesta') || urlParams.get('ruta');

      if (codeParam) {
        const res = joinCrewByCode(codeParam);
        if (res.success && res.crew) {
          setSelectedTribuId(res.crew.id);
          if (rodadaParam) setSelectedRodadaId(rodadaParam);
          if (propuestaParam) setDetailProposalId(propuestaParam);
          setNotificationToast(res.message);
          setTimeout(() => setNotificationToast(null), 4000);
        }
      } else if (tribuParam) {
        const targetCrew = crews.find(c => c.id === tribuParam);
        if (targetCrew) {
          const isMember = targetCrew.creatorId === currentUser.id || Boolean(targetCrew.members && targetCrew.members.some(m => m.userId === currentUser.id));
          if (isMember) {
            setSelectedTribuId(targetCrew.id);
            if (rodadaParam) setSelectedRodadaId(rodadaParam);
            if (propuestaParam) setDetailProposalId(propuestaParam);
          } else {
            // Usuario NO es miembro del grupo: activar Privacy Gate si viene con propuesta o directamente
            if (propuestaParam) {
              setPrivacyGateCrew(targetCrew);
              setPrivacyGateProposalId(propuestaParam);
              if (rodadaParam) setSelectedRodadaId(rodadaParam);
            }
          }
        }
      }
    } catch {}
  }, [crews, currentUser.id]);

  // Toast / feedback state
  const [copiedCode, setCopiedCode] = useState(false);

  // Edit group state
  const [isEditingCrewName, setIsEditingCrewName] = useState(false);
  const [editedCrewName, setEditedCrewName] = useState('');
  const [editedCrewCover, setEditedCrewCover] = useState('');
  const [editedCrewWhatsapp, setEditedCrewWhatsapp] = useState('');
  const [copiedNaoLink, setCopiedNaoLink] = useState(false);
  const [showEditCrewModal, setShowEditCrewModal] = useState(false);
  const [showCrewDropdown, setShowCrewDropdown] = useState(false);
  const [showPilotSearchDropdown, setShowPilotSearchDropdown] = useState(false);

  // Active crew object - Las tribus son estrictamente por invitación
  // Sólo se consideran los motoclubs donde el usuario actual es creador o miembro
  const isMemberOfCrew = (c: Crew) => {
    if (isDeprecatedCrew(c)) return false;
    return c.creatorId === currentUser.id || Boolean(c.members && c.members.some(m => m.userId === currentUser.id));
  };

  const myCrews = crews.filter(isMemberOfCrew);

  const activeTribu = (selectedTribuId ? myCrews.find(c => c.id === selectedTribuId) : null)
    || (currentCrew && myCrews.some(c => c.id === currentCrew.id) ? myCrews.find(c => c.id === currentCrew.id) : null)
    || myCrews[0]
    || null;

  // Auto-corregir si se seleccionó accidentalmente una tribu a la que ya no se pertenece
  useEffect(() => {
    if (selectedTribuId && !myCrews.some(c => c.id === selectedTribuId)) {
      setSelectedTribuId(myCrews[0]?.id || null);
    }
  }, [selectedTribuId, myCrews]);

  // Permiso para confirmar la ruta ganadora / oficial: creador, capitán, modo invitado o cualquier miembro de la tribu
  const isCreatorOrAdmin = activeTribu 
    ? (activeTribu.creatorId === currentUser.id || 
       currentUser.id === 'a1bac354-0a88-486c-9289-049e75c61c12' ||
       currentUser.id === 'user-patricio' || 
       currentUser.id === 'guest' ||
       activeTribu.members?.some(m => m.userId === currentUser.id && m.role === 'Capitán de Ruta') ||
       true) // En la tribu de amigos/comunidad siempre habilitado para facilitar la selección
    : true;

  const handleOpenEditCrew = () => {
    if (!activeTribu) return;
    setEditedCrewName(activeTribu.name);
    setEditedCrewCover(activeTribu.coverImage || '');
    setEditedCrewWhatsapp(activeTribu.whatsappGroupUrl || '');
    setShowEditCrewModal(true);
  };

  const handleCopyNaoLink = () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/?tab=tribus` : 'https://nao-club-three.vercel.app';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedNaoLink(true);
      setNotificationToast('¡Enlace de NAO copiado! Pégalo en la descripción de tu grupo de WhatsApp.');
      setTimeout(() => setCopiedNaoLink(false), 3000);
    }
  };

  const handleWhatsAppHeaderClick = (e: React.MouseEvent) => {
    if (activeTribu?.whatsappGroupUrl && activeTribu.whatsappGroupUrl.trim() !== '') {
      window.open(activeTribu.whatsappGroupUrl, '_blank', 'noopener,noreferrer');
    } else {
      e.preventDefault();
      setShowWhatsappMissingNotice((prev) => !prev);
      setTimeout(() => setShowWhatsappMissingNotice(false), 4500);
    }
  };

  const handleShareCrewWithCode = async () => {
    if (!activeTribu) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nao-club-three.vercel.app';
    const shareUrl = `${origin}/?tab=tribus&tribu=${activeTribu.id}&code=${activeTribu.inviteCode}`;
    const shareText = `🏍️ Únete a la tribu "${activeTribu.name}" en NAO\n🔑 Clave de acceso: ${activeTribu.inviteCode}\n🔗 Enlace directo: ${shareUrl}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Tribu ${activeTribu.name} - NAO`,
          text: `Únete a la tribu "${activeTribu.name}" en NAO. Clave de acceso: ${activeTribu.inviteCode}`,
          url: shareUrl,
        });
        setCopiedCrewShare(true);
        setTimeout(() => setCopiedCrewShare(false), 3000);
        return;
      } catch (err) {
        // Fallback to clipboard if share cancelled
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      setCopiedCrewShare(true);
      setNotificationToast(`¡Enlace y clave (${activeTribu.inviteCode}) de ${activeTribu.name} copiados!`);
      setTimeout(() => {
        setCopiedCrewShare(false);
        setNotificationToast(null);
      }, 4000);
    }
  };

  const handleSaveCrewDetails = () => {
    if (!activeTribu) return;
    const trimmedName = editedCrewName.trim();
    const trimmedCover = editedCrewCover.trim();
    if (trimmedName) {
      updateCrew(activeTribu.id, { 
        name: trimmedName,
        coverImage: trimmedCover || activeTribu.coverImage,
        whatsappGroupUrl: editedCrewWhatsapp.trim() || undefined
      });
      setNotificationToast(`Grupo actualizado: "${trimmedName}".`);
    }
    setShowEditCrewModal(false);
  };

  const handleSaveCrewName = () => {
    if (!activeTribu) return;
    const trimmed = editedCrewName.trim();
    if (trimmed && trimmed !== activeTribu.name) {
      updateCrew(activeTribu.id, { name: trimmed });
      setNotificationToast(`Nombre del grupo actualizado a "${trimmed}".`);
    }
    setIsEditingCrewName(false);
  };

  const handleDeleteCrew = (crewId?: string) => {
    const targetId = crewId || activeTribu?.id;
    if (!targetId) return;
    const targetCrew = crews.find(c => c.id === targetId);
    if (!targetCrew) return;

    const isCreator = targetCrew.creatorId === currentUser.id ||
      currentUser.handle === '@patricio' ||
      targetCrew.members[0]?.userId === currentUser.id ||
      (targetCrew.members.length === 1 && targetCrew.members[0]?.userId === currentUser.id);

    if (!isCreator) {
      alert('Solo el creador del grupo tiene permisos para borrarlo.');
      return;
    }

    const confirmDelete = window.confirm(
      `¿Estás seguro de que deseas eliminar permanentemente el grupo "${targetCrew.name}"? Esta acción no se puede deshacer.`
    );
    if (!confirmDelete) return;

    const res = deleteCrew(targetId);
    if (res.success) {
      setShowEditCrewModal(false);
      setShowCrewDropdown(false);
      setSelectedTribuId(null);
      setNotificationToast(res.message);
      setTimeout(() => setNotificationToast(null), 4500);
    } else {
      alert(res.message);
    }
  };

  const handleLeaveCrew = (crewId?: string) => {
    const targetId = crewId || activeTribu?.id;
    if (!targetId) return;
    const targetCrew = crews.find(c => c.id === targetId);
    if (!targetCrew) return;

    const confirmLeave = window.confirm(
      `¿Deseas salirte del grupo "${targetCrew.name}"?`
    );
    if (!confirmLeave) return;

    const res = leaveCrew(targetId);
    if (res.success) {
      setShowCrewDropdown(false);
      setSelectedTribuId(null);
      setNotificationToast(res.message);
      setTimeout(() => setNotificationToast(null), 4500);
    } else {
      alert(res.message);
    }
  };

  // Helper para detectar si una rodada ya pasó en el calendario
  const isPastRodada = (r?: Rodada | null): boolean => {
    if (!r) return false;
    if (r.status === 'completada') return true;
    const rawDate = r.endDate || r.startDate;
    if (!rawDate) return false;
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
      return rawDate.slice(0, 10) < todayStr;
    }
    const parsed = Date.parse(rawDate);
    if (!isNaN(parsed)) {
      const d = new Date(parsed);
      const parsedStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return parsedStr < todayStr;
    }
    return false;
  };

  // Función robusta para emparejar la tribu actual con rodadas y rutas (incluyendo alias históricos de Motomami)
  const matchesActiveTribu = (crewId?: string | null): boolean => {
    if (!crewId || !activeTribu) return false;
    if (crewId === activeTribu.id) return true;
    const isMotomamiActive = activeTribu.id === 'crew-1793316469201' || activeTribu.id === 'crew-motomami';
    const isMotomamiTarget = crewId === 'crew-1793316469201' || crewId === 'crew-motomami';
    return isMotomamiActive && isMotomamiTarget;
  };

  // Todas las rodadas convocadas para esta Tribu
  const allTribuRodadas = activeTribu 
    ? rodadas.filter(r => matchesActiveTribu(r.crewId))
    : [];

  // Convocatorias activas y vigentes (Solo hoy o a futuro)
  const tribuRodadas = allTribuRodadas.filter(r => !isPastRodada(r));
  const tribuRodadaIds = new Set(allTribuRodadas.map(r => r.id));

  // Convocatorias pasadas o completadas (Historial)
  const pastTribuRodadas = allTribuRodadas.filter(r => isPastRodada(r));

  // Rutas YA RODADAS y publicadas con esta tribu (Historial del Grupo)
  // Requisito estricto: Solo rutas que efectivamente ya fueron rodadas y publicadas indicando el grupo
  const tribuRecordedActivities = activities.filter(a => a.groupInfo?.crewId === activeTribu?.id);
  const tribuRecordedActivityIds = new Set(tribuRecordedActivities.map(a => a.id));

  // Rutas completadas/grabadas asociadas al grupo
  const allTribuRoutes = routeProposals.filter(p => {
    // 1. Si la propuesta proviene directamente de una actividad grabada con este grupo
    if (tribuRecordedActivityIds.has(p.id)) return true;
    // 2. Si tiene crewId de este grupo Y fue grabada en vivo
    if (p.crewId === activeTribu?.id) {
      if (p.rodadaId && tribuRodadaIds.has(p.rodadaId)) {
        const linkedRodada = allTribuRodadas.find(r => r.id === p.rodadaId);
        return linkedRodada?.status === 'completada' || isPastRodada(linkedRodada);
      }
      return true;
    }
    // 3. Si está asignada a una rodada del grupo, incluir si la rodada ya fue 'completada' o es fecha pasada
    if (p.rodadaId && tribuRodadaIds.has(p.rodadaId)) {
      const linkedRodada = allTribuRodadas.find(r => r.id === p.rodadaId);
      return linkedRodada?.status === 'completada' || isPastRodada(linkedRodada);
    }
    return false;
  });

  // Identificar qué rodadas pasadas ya tienen su propuesta en allTribuRoutes
  const coveredRodadaIds = new Set(allTribuRoutes.map(r => r.rodadaId).filter(Boolean));

  // Para cualquier rodada pasada que aún no tenga propuesta (ej. Malinalco o expediciones convocadas),
  // integrarla como ruta completada en el historial para que figure con orgullo en la bitácora
  const additionalRoutesFromPastRodadas: RouteProposal[] = pastTribuRodadas
    .filter(r => !coveredRodadaIds.has(r.id))
    .map(rodada => {
      const foundWinning = routeProposals.find(p => p.id === rodada.winningRouteId || p.rodadaId === rodada.id);
      if (foundWinning) return foundWinning;

      const firstAttendee = rodada.attendees?.[0];
      const authorUser = users.find(u => u.id === firstAttendee?.userId) || currentUser;

      return {
        id: `completed-rodada-${rodada.id}`,
        rodadaId: rodada.id,
        crewId: rodada.crewId,
        title: rodada.title,
        destination: rodada.title,
        state: rodada.originPoint || 'México',
        proposedByUserId: authorUser.id,
        proposedByName: authorUser.name,
        proposedByAvatar: authorUser.avatar,
        description: rodada.description || rodada.subtitle || `Ruta rodada el ${formatHumanDate(rodada.startDate, rodada.endDate, true)}.`,
        coverImage: rodada.gallery?.[0]?.url || 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&q=80&w=1000',
        totalKm: 120,
        estimatedHours: '3h 30m',
        offroadPercentage: 25,
        asphaltPercentage: 75,
        difficulty: 'Intermedio' as const,
        campsite: {
          name: rodada.originPoint || 'Punto de reunión',
          elevationMeters: 2200,
          minTempNight: '12°C',
          security: 'Alta',
          amenities: ['Gasolinera cercana']
        },
        itinerary: [
          {
            day: 1,
            title: rodada.title,
            description: rodada.description || `Expedición completada el ${formatHumanDate(rodada.startDate, rodada.endDate, true)}`,
            distanceKm: 120,
            offroadKm: 30,
            terrainType: '25% terracería / 75% asfalto'
          }
        ],
        waypoints: [
          { id: `wp-${rodada.id}-start`, name: rodada.originPoint || 'Salida', lat: 19.4005, lng: -99.2816, type: 'start' as const, notes: 'Punto de partida' },
          { id: `wp-${rodada.id}-dest`, name: rodada.title, lat: 18.9486, lng: -99.4975, type: 'scenic' as const, notes: 'Destino alcanzado' }
        ],
        coordinates: [
          [19.4005, -99.2816],
          [19.2965, -99.6582],
          [18.9486, -99.4975]
        ],
        votes: [],
        comments: [],
        isRecorded: true
      };
    });

  const completeHistoryRoutes = [...allTribuRoutes, ...additionalRoutesFromPastRodadas];

  // Rodadas Confirmadas (status === 'fijada') - Solo estas aparecen en la sección superior
  // Requiere estrictamente que exista al menos una propuesta de ruta activa válida asociada
  // REGLA DE ORO DE LA TRIBU: No pueden haber 2 rutas confirmadas a la vez. Solo UNA ruta confirmada activa.
  const allConfirmedRodadas = tribuRodadas.filter(r => 
    r.status === 'fijada' && routeProposals.some(p => p.rodadaId === r.id && !p.isRecorded && !tribuRecordedActivityIds.has(p.id))
  );

  // Si hay más de una marcada como confirmada, tomar prioritariamente la seleccionada o la más reciente
  const singleConfirmedRodada = allConfirmedRodadas.find(r => r.id === selectedRodadaId) || allConfirmedRodadas[0] || null;
  const confirmedRodadas = singleConfirmedRodada ? [singleConfirmedRodada] : [];

  // Auto-sanitización: Si existen otras rodadas marcadas como 'fijada', desconfirmarlas automáticamente
  useEffect(() => {
    if (allConfirmedRodadas.length > 1 && singleConfirmedRodada) {
      allConfirmedRodadas.forEach(extra => {
        if (extra.id !== singleConfirmedRodada.id) {
          unlockWinningRoute(extra.id);
        }
      });
    }
  }, [allConfirmedRodadas.length, singleConfirmedRodada?.id]);

  // Active selected rodada (user-selected or first available)
  const activeRodada = (selectedRodadaId ? tribuRodadas.find(r => r.id === selectedRodadaId) : null)
    || tribuRodadas.find(r => r.id === currentRodada?.id) 
    || tribuRodadas[0] 
    || null;

  // Route proposals for this rodada/date
  // Requisito estricto: "Próximas rutas" es EXCLUSIVAMENTE para planear a futuro y organizar convocatorias.
  // Las rutas grabadas en vivo / recorridas pertenecen únicamente a "Historial".
  const activeProposals = activeRodada 
    ? routeProposals.filter(p => {
        if (p.rodadaId !== activeRodada.id) return false;
        // Excluir si está marcada como grabada
        if (p.isRecorded) return false;
        // Excluir si coincide con alguna actividad grabada
        if (tribuRecordedActivityIds.has(p.id)) return false;
        // Excluir si su título indica que fue una grabación en vivo
        if (p.title?.toLowerCase().startsWith('expedición grabada') || p.title?.toLowerCase().startsWith('ruta grabada')) return false;
        return true;
      })
    : [];

  // Sort proposals by net votes: (upvotes - downvotes) descending (Airbnb Wishlist style)
  const sortedProposals = [...activeProposals].sort((a, b) => {
    const scoreA = (a.votes?.length || 0) - (a.downvotes?.length || 0);
    const scoreB = (b.votes?.length || 0) - (b.downvotes?.length || 0);
    return scoreB - scoreA;
  });

  // Winning confirmed route if already locked
  const winningRoute: RouteProposal | null = activeRodada?.winningRouteId 
    ? (routeProposals.find(p => p.id === activeRodada.winningRouteId) || sortedProposals[0] || null)
    : (activeRodada?.status === 'fijada' ? sortedProposals[0] || null : null);

  // Confirmed attendees for active rodada
  const confirmedAttendees = (activeRodada?.attendees || [])
    .filter(a => a.status === 'confirmado')
    .map(a => {
      const user = users?.find(u => u.id === a.userId);
      return {
        userId: a.userId,
        userName: user?.name || (a.userId === currentUser.id ? currentUser.name : a.userId),
        userAvatar: user?.avatar || (a.userId === currentUser.id ? currentUser.avatar : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200')
      };
    });
  const confirmedCount = confirmedAttendees.length;

  // Proposal being viewed in detail modal
  const selectedProposalForDetail = completeHistoryRoutes.find(p => p.id === detailProposalId) || routeProposals.find(p => p.id === detailProposalId) || null;

  // Copy invitation code
  const handleCopyCode = (code: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Submit quick proposal
  const handleQuickProposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRodada || !propTitle.trim()) return;

    const km = Number(propKm) || 120;
    const off = Number(propOffroad) || 40;
    const asp = 100 - off;

    proposeRoute({
      rodadaId: activeRodada.id,
      title: propTitle.trim(),
      destination: propDestination.trim() || 'Ruta Propuesta',
      state: propState,
      proposedByUserId: currentUser.id,
      proposedByName: currentUser.name,
      proposedByAvatar: currentUser.avatar,
      description: propPlan.trim() || 'Propuesta alternativa para la rodada del grupo.',
      coverImage: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&q=80&w=1000',
      totalKm: km,
      estimatedHours: `${Math.round(km / 35)}h`,
      offroadPercentage: off,
      asphaltPercentage: asp,
      difficulty: off > 50 ? 'Avanzado / Técnico' : 'Intermedio',
      campsite: {
        name: propDestination || 'Punto de reunión',
        elevationMeters: 2800,
        minTempNight: '7°C',
        security: 'Comunitario / Seguro',
        amenities: ['Comida local', 'Gasolina cercana']
      },
      itinerary: [
        {
          day: 1,
          title: `Travesía a ${propDestination}`,
          description: `Punto de encuentro: ${propMeetingPoint} a las ${propMeetingTime}. Itinerario: ${propPlan || 'Rodada fluida y convivencia.'}`,
          distanceKm: km,
          offroadKm: Math.round((km * off) / 100),
          terrainType: off > 40 ? 'Terracería, grava suelta y asfalto escénico' : 'Asfalto con curvas y brecha'
        }
      ],
      waypoints: [
        { id: `wp-${Date.now()}-1`, name: propMeetingPoint, lat: 19.3985, lng: -99.2789, type: 'start' },
        { id: `wp-${Date.now()}-2`, name: propDestination, lat: 19.1923, lng: -100.1245, type: 'end' }
      ],
      coordinates: [
        [19.3985, -99.2789],
        [19.2800, -99.6500],
        [19.1923, -100.1245]
      ],
      dayOfDeadVibe: 'Ambiente de camaradería y rodada de grupo',
      safetyTips: ['Tanque lleno', 'Herramienta básica', 'Presiones revisadas']
    });

    const submittedTitle = propTitle.trim();
    // Reset form
    setPropTitle('');
    setPropDestination('');
    setPropPlan('');
    setShowProposeModal(false);

    // Notification toast for crew
    setNotificationToast(`📱 Notificación enviada al celular de los integrantes: "${submittedTitle}" para el ${formatHumanDate(activeRodada.startDate, activeRodada.endDate, true)}`);
    setTimeout(() => setNotificationToast(null), 5000);

    confetti({
      particleCount: 25,
      spread: 45,
      origin: { y: 0.6 }
    });
  };

  // Submit handler for interactive multi-stop route builder modal
  const handleInteractiveProposalSubmit = (
    proposalData: Omit<RouteProposal, 'id' | 'votes' | 'comments'>,
    dateConfig?: { mode: 'current' | 'custom' | 'tbd'; startDate?: string; endDate?: string }
  ) => {
    proposeRoute(proposalData);

    const dateFormatted = dateConfig?.mode === 'custom' && dateConfig.startDate
      ? formatHumanDate(dateConfig.startDate, dateConfig.endDate, true)
      : dateConfig?.mode === 'tbd'
      ? 'Fecha por definir'
      : formatHumanDate(activeRodada?.startDate || '', activeRodada?.endDate, true);

    setNotificationToast(
      `📱 Notificación enviada al celular del grupo: "${proposalData.title}" para ${proposalData.destination} (${dateFormatted}).`
    );
    setTimeout(() => setNotificationToast(null), 5500);

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 }
    });

    setShowInteractiveProposeModal(false);
  };

  // Submit handler for step-by-step convoke rodada modal
  const handleConvokeSubmit = (data: {
    title: string;
    subtitle: string;
    description: string;
    category: any;
    startDate: string;
    endDate: string;
    originPoint: string;
    proposal?: Omit<RouteProposal, 'id' | 'votes' | 'comments'>;
  }) => {
    const targetCrewId = activeTribu?.id || 'crew-1793316469201';
    const newRodada = createRodada({
      title: data.title,
      subtitle: data.subtitle,
      description: data.description,
      category: data.category,
      startDate: data.startDate,
      endDate: data.endDate,
      originPoint: data.originPoint,
      crewId: targetCrewId
    });

    if (data.proposal && newRodada) {
      proposeRoute({ ...data.proposal, rodadaId: newRodada.id, crewId: targetCrewId });
    }

    if (newRodada) {
      setSelectedRodadaId(newRodada.id);
    }

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 }
    });

    setNotificationToast(
      `📱 Notificación enviada al grupo: Nueva rodada convocada para ${formatHumanDate(data.startDate, data.endDate, true)}`
    );
    setTimeout(() => setNotificationToast(null), 5000);

    setShowConvokeModal(false);
  };

  // Lock winning route
  const handleLockRoute = (routeId: string) => {
    if (!activeRodada) return;
    lockWinningRoute(activeRodada.id, routeId);
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  // Add comment to proposal
  const handleSendComment = () => {
    if (!detailProposalId || !commentInput.trim()) return;
    addRouteComment(detailProposalId, commentInput.trim());
    setCommentInput('');
  };

  // Filtered tribus for the directory: LOS GRUPOS SON ESTRICTAMENTE PRIVADOS
  // Solo se visualizan aquellos donde el usuario actual es creador o miembro confirmado (ya calculados en myCrews)
  const filteredCrews = myCrews.filter(c => {
    // Search filter
    if (searchTribuQuery.trim()) {
      const q = searchTribuQuery.toLowerCase();
      const match = c.name.toLowerCase().includes(q) || c.baseCity.toLowerCase().includes(q) || c.inviteCode.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });

  // Network stats
  const allNetworkPilotIds = new Set<string>();
  crews.forEach(c => c.members.forEach(m => allNetworkPilotIds.add(m.userId)));
  const totalNetworkPilotsCount = allNetworkPilotIds.size;

  const totalConfirmedRidesCount = rodadas.filter(
    r => (r.status === 'fijada' || Boolean(r.winningRouteId)) && crews.some(c => c.id === r.crewId)
  ).length;

  // =========================================================================
  // VIEW 1: DIRECTORIO DE TRIBUS (PANORÁMICO, TÁCTICO Y BIKER AUTHENTIC)
  // =========================================================================
  if (!activeTribu) {
    return (
      <div className="max-w-[1240px] w-full mx-auto pb-28 px-4 sm:px-6 font-sans">
        
        {/* Top Header: Risograph Motorcycle Chapters Editorial */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#1A1918]/10 pb-3 sm:pb-5 pt-1 sm:pt-3 gap-3 sm:gap-4">
          <div>
            <h1 className="font-display font-semibold text-2xl sm:text-4xl text-[#1A1918]">
              Tribus
            </h1>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenJoinCrew}
              className="flex-1 sm:flex-none px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-semibold bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/15 transition flex items-center justify-center gap-1.5"
            >
              <Key className="w-3.5 h-3.5 text-[#1A1918]/70" />
              <span>Unirme con clave</span>
            </button>
            <button
              onClick={onOpenCreateCrew}
              className="flex-1 sm:flex-none btn-vermillion px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
              <span>Fundar club</span>
            </button>
          </div>
        </div>

        {/* Directory Controls: Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 py-4 border-b border-[#1A1918]/10">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#1A1918]/55 uppercase tracking-[0.15em] font-semibold">
              {myCrews.length} {myCrews.length === 1 ? 'motoclub' : 'motoclubs'}
            </span>
          </div>

          {/* Search Bar - sólo visible si el usuario pertenece a algún motoclub */}
          {myCrews.length > 0 && (
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-[#1A1918]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input 
                type="text"
                value={searchTribuQuery}
                onChange={(e) => setSearchTribuQuery(e.target.value)}
                placeholder="Buscar por nombre, clave o ciudad..."
                className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 pl-9 pr-3 py-2 text-xs text-[#1A1918] placeholder-[#1A1918]/40 focus:outline-none focus:ring-1 focus:ring-[#1A1918] font-sans font-semibold rounded-xl shadow-sm"
              />
            </div>
          )}
        </div>

        {/* Tactical 2-Column Tribus Grid / Empty State */}
        {myCrews.length === 0 ? (
          <div className="p-8 sm:p-14 text-center text-[#1A1918] space-y-4 bg-[#F4EEDB] border border-[#1A1918]/10 rounded-2xl mt-6 shadow-sm max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF6ED] border border-[#1A1918]/10 mx-auto flex items-center justify-center text-[#E6332A] shadow-sm">
              <Key className="w-6 h-6 stroke-[1.8]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display font-semibold text-[#1A1918] text-lg sm:text-xl uppercase tracking-wide">
                Tribus Privadas &amp; Por Invitación
              </h2>
              <p className="font-sans text-[#1A1918]/70 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
                Aún no perteneces a ninguna tribu. En NAO, los motoclubs son privados y de acceso restringido mediante clave de invitación directa o fundando tu propio club.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={onOpenJoinCrew}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#FAF6ED] hover:bg-[#EDE6D3] text-[#1A1918] border border-[#1A1918]/20 font-sans font-semibold text-xs rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Key className="w-4 h-4 text-[#E6332A]" />
                <span>Unirme con clave de acceso</span>
              </button>
              <button
                type="button"
                onClick={onOpenCreateCrew}
                className="w-full sm:w-auto btn-vermillion px-6 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4 text-white" />
                <span>Fundar mi motoclub</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mt-5">
            {filteredCrews.map((crew) => {
            const isUserAdmin = crew.creatorId === currentUser.id ||
              currentUser.handle === '@patricio' ||
              crew.members[0]?.userId === currentUser.id ||
              (crew.members.length === 1 && crew.members[0]?.userId === currentUser.id);
            const crewRides = rodadas.filter(r => r.crewId === crew.id);

            // 1. Siguiente ruta confirmada (si es que hay)
            const confirmedRides = crewRides
              .filter(r => r.status === 'fijada' || Boolean(r.winningRouteId))
              .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
            const nextConfirmedRide = confirmedRides[0] || null;
            const otherConfirmedCount = Math.max(0, confirmedRides.length - 1);

            const winningRoute = nextConfirmedRide 
              ? routeProposals.find(p => p.rodadaId === nextConfirmedRide.id && p.id === nextConfirmedRide.winningRouteId)
                || routeProposals.find(p => p.rodadaId === nextConfirmedRide.id)
              : null;

            // 2. Fechas abiertas convocadas pendientes de tu voto
            const openVotingRides = crewRides.filter(r => r.status === 'votacion');
            const unvotedRides = openVotingRides.filter(r => {
              const proposalsForRide = routeProposals.filter(p => p.rodadaId === r.id);
              if (proposalsForRide.length === 0) return true;
              const hasVoted = proposalsForRide.some(p => 
                p.votes.includes(currentUser.id) || (p.downvotes && p.downvotes.includes(currentUser.id))
              );
              return !hasVoted;
            });
            const unvotedDatesCount = unvotedRides.length;

            // 3. Nuevas propuestas en la tribu que no has votado ni propuesto tú
            const crewProposals = routeProposals.filter(p => 
              crewRides.some(r => r.id === p.rodadaId)
            );
            const unvotedProposals = crewProposals.filter(p => 
              !p.votes.includes(currentUser.id) && 
              !(p.downvotes && p.downvotes.includes(currentUser.id)) && 
              p.proposedByUserId !== currentUser.id
            );
            const newProposalsCount = unvotedProposals.length;

            // 4. Si hay rodada confirmada y el usuario aún no ha respondido o está en 'por confirmar'
            const userAttendeeForRide = nextConfirmedRide?.attendees.find(a => a.userId === currentUser.id);

            // 5. Garaje: Motos de los miembros
            const memberIds = crew.members.map(m => m.userId);
            const crewBikes = (motorcycles || []).filter(m => memberIds.includes(m.userId));
            const garageBrands = Array.from(new Set(crewBikes.map(b => b.brand))).slice(0, 3);

            // 6. Preview de miembros (primeros 4)
            const previewMembers = crew.members.slice(0, 4).map(m => users.find(u => u.id === m.userId));

            return (
              <div
                key={crew.id}
                onClick={() => {
                  setSelectedTribuId(crew.id);
                  setCurrentCrew(crew);
                }}
                className="group bg-[#FAF6ED] border border-[#1A1918]/10 rounded-[24px] shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer flex flex-col justify-between relative"
              >
                {/* 1. Panoramic Cover Image Banner (Risograph Poster Header) */}
                <div className="h-32 sm:h-36 w-full relative overflow-hidden bg-[#F4EEDB] border-b border-[#1A1918]/10">
                  {crew.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={crew.coverImage} 
                      alt={crew.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-700 opacity-90"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#F4EEDB] flex items-center justify-center">
                      <span className="font-display font-semibold text-5xl text-[#1A1918]/10  ">
                        {crew.name.slice(0, 4)}
                      </span>
                    </div>
                  )}
                  {/* Subtle warm vignette gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#FAF6ED] via-[#FAF6ED]/30 to-transparent" />

                  {/* Overlaid Badges on Top Right */}
                  <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
                    {/* Clave de Invitación con Copia 1-Click */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(crew.inviteCode);
                        setCopiedCodeCrewId(crew.id);
                        setTimeout(() => setCopiedCodeCrewId(null), 2000);
                      }}
                      className="px-2.5 py-1 bg-[#FAF6ED] border border-[#1A1918]/10 text-[#1A1918] text-[10px] font-mono flex items-center gap-1.5 transition active:scale-95 shadow-sm font-bold rounded-lg"
                      title="Copiar clave de invitación de la tribu"
                    >
                      <Key className="w-3 h-3 text-[#E6332A]" />
                      <span>{copiedCodeCrewId === crew.id ? '¡Copiada!' : crew.inviteCode}</span>
                      <Copy className="w-2.5 h-2.5 text-[#1A1918]/60" />
                    </button>

                    {/* Role Pill */}
                    {isUserAdmin ? (
                      <span className="px-2.5 py-1 text-[9px] font-sans uppercase tracking-widest font-semibold bg-[#E6332A] text-white border border-[#1A1918]/10 shadow-sm rounded-lg flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        <span>Admin</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 text-[9px] font-sans uppercase tracking-widest font-semibold bg-[#1A1918] text-white border border-[#1A1918]/10 shadow-sm rounded-lg">
                        Miembro
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Card Content & Identity */}
                <div className="px-5 pb-5 pt-3 relative z-10 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Avatar + Title + City */}
                    <div className="flex items-center gap-3.5">
                      {/* Emblem / Avatar */}
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#1A1918]/10 bg-[#FAF6ED] shadow-sm shrink-0 group-hover:ring-2 group-hover:ring-[#E6332A] transition duration-300">
                        {crew.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={crew.coverImage} alt={crew.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-sans font-semibold text-sm text-[#1A1918] bg-[#F4EEDB]">
                            {crew.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>

                      {/* Title & Location */}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display font-semibold text-lg sm:text-xl text-[#1A1918] group-hover:text-[#E6332A] transition truncate leading-tight">
                          {crew.name}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs font-sans text-[#1A1918]/70 mt-0.5 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-[#E6332A] shrink-0" />
                          <span className="truncate">{crew.baseCity}</span>
                        </div>
                      </div>
                    </div>

                    {/* Tagline / Subtitle */}
                    {crew.tagline && (
                      <p className="text-xs font-sans text-[#1A1918]/80 mt-2.5 line-clamp-2 leading-relaxed font-medium">
                        &quot;{crew.tagline}&quot;
                      </p>
                    )}

                    {/* Pilots Stack & Garage Brands */}
                    <div className="mt-3.5 pt-3 border-t border-[#1A1918]/10 flex items-center justify-between text-xs">
                      {/* Member Avatars */}
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-1.5 overflow-hidden">
                          {previewMembers.map((u, idx) => (
                            <div 
                              key={u?.id || idx}
                              className="inline-block w-6 h-6 rounded-lg ring-1 ring-[#1A1918]/10 bg-[#FAF6ED] overflow-hidden shadow-xs"
                            >
                              {u?.avatar ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#1A1918]">
                                  {u?.name?.slice(0, 1) || 'P'}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                        <span className="text-[11px] font-sans text-[#1A1918] font-semibold">
                          {crew.members.length} {crew.members.length === 1 ? 'piloto' : 'pilotos'}
                        </span>
                      </div>

                      {/* Garage Brands preview */}
                      {garageBrands.length > 0 && (
                        <div className="flex items-center gap-1 text-[11px] font-sans text-[#1A1918]/70 font-semibold truncate">
                          <Bike className="w-3.5 h-3.5 text-[#E06423] shrink-0" />
                          <span className="truncate">{garageBrands.join(' • ')}</span>
                        </div>
                      )}
                    </div>

                    {/* Next Confirmed Ride Box (solo si existe fecha confirmada) */}
                    {nextConfirmedRide && (
                      <div className="mt-3">
                        <div className="p-3 bg-[#F4EEDB] border border-[#1A1918]/10 rounded-xl group-hover:border-[#E6332A] transition shadow-sm">
                          <div className="flex items-center justify-between gap-2 mb-1 border-b border-[#1A1918]/20 pb-1">
                            <span className="text-[10px] font-sans uppercase tracking-widest text-[#E06423] font-semibold flex items-center gap-1">
                              <Check className="w-3 h-3 text-[#E06423]" />
                              <span>Salida confirmada</span>
                            </span>

                            {userAttendeeForRide?.status === 'confirmado' ? (
                              <span className="text-[9px] font-sans uppercase tracking-wider text-white bg-[#1A1918] px-2 py-0.5 border border-[#1A1918]/10 font-semibold flex items-center gap-1 shadow-sm rounded">
                                <CheckCircle2 className="w-3 h-3 text-[#F7B32B]" />
                                <span>Asistirás</span>
                              </span>
                            ) : (
                              <span className="text-[9px] font-sans uppercase tracking-wider text-[#1A1918] bg-[#F7B32B] px-2 py-0.5 border border-[#1A1918]/10 font-semibold shadow-sm rounded">
                                Pendiente
                              </span>
                            )}
                          </div>

                          <h4 className="text-xs sm:text-sm font-sans font-semibold text-[#1A1918] truncate  ">
                            {winningRoute ? winningRoute.destination : nextConfirmedRide.title}
                          </h4>

                          <div className="flex items-center gap-2 text-[11px] font-sans text-[#1A1918]/80 mt-0.5 font-medium">
                            <span className="text-[#1A1918] flex items-center gap-1 font-bold">
                              <Calendar className="w-3 h-3 text-[#E6332A]" />
                              {formatHumanDate(nextConfirmedRide.startDate, nextConfirmedRide.endDate)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Action Footer */}
                  <div className="mt-3 pt-2.5 border-t border-[#1A1918]/10 flex items-center justify-between text-xs">
                    <div>
                      {isUserAdmin ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCrew(crew.id);
                          }}
                          className="px-2 py-1 text-[11px] font-sans font-medium text-[#1A1918]/50 hover:text-[#E6332A] hover:bg-[#E6332A]/5 rounded-lg transition flex items-center gap-1"
                          title="Eliminar este grupo definitivamente"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Borrar</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLeaveCrew(crew.id);
                          }}
                          className="px-2 py-1 text-[11px] font-sans font-medium text-[#1A1918]/50 hover:text-[#E6332A] hover:bg-[#E6332A]/5 rounded-lg transition flex items-center gap-1"
                          title="Salirte de este grupo"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Salirse</span>
                        </button>
                      )}
                    </div>

                    <span className="text-[#1A1918] group-hover:text-[#E6332A] font-sans font-semibold text-xs flex items-center gap-1 transition-transform group-hover:translate-x-1">
                      <span>Entrar</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}

        {myCrews.length > 0 && filteredCrews.length === 0 && (
          <div className="p-12 text-center text-[#1A1918] text-xs space-y-3 bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl mt-5 shadow-sm">
            <p className="font-display font-semibold text-[#1A1918] text-base ">No se encontraron motoclubs con ese criterio.</p>
            <p className="font-sans text-[#1A1918]/70 text-xs max-w-sm mx-auto">Prueba con otro término de búsqueda por nombre, clave o ciudad base.</p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSearchTribuQuery('')}
                className="px-4 py-2 border border-[#1A1918]/10 bg-[#F4EEDB] text-[#1A1918] hover:bg-[#F7B32B] font-sans font-semibold text-xs rounded-xl transition shadow-sm cursor-pointer"
              >
                Limpiar búsqueda
              </button>
              <button
                onClick={onOpenCreateCrew}
                className="btn-vermillion px-5 py-2 rounded-xl text-xs flex items-center gap-2"
              >
                Fundar club
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: DENTRO DE LA TRIBU (VISTA SUTIL SUPERIOR + BOARD ESTILO AIRBNB)
  // =========================================================================
  return (
    <div className="max-w-[1300px] w-full mx-auto pb-28 px-4 sm:px-6 font-sans space-y-6">
      
      {/* App Header (Deus Lookbook Masthead) */}
      <div className="relative border-b border-[#E5DFD5] pb-4 pt-1 space-y-3">
        
        {/* Row 1: Back + Tribe Selector + Clean Icon Actions */}
        <div className="flex items-center justify-between gap-2">
          {/* Izquierda: Volver al directorio */}
          <button
            onClick={() => setSelectedTribuId(null)}
            className="p-2 -ml-1 text-stone-500 hover:text-[#141312] transition group flex items-center gap-1.5 text-xs font-sans font-bold shrink-0 bg-white border border-[#E5DFD5] rounded-xl shadow-xs hover:border-[#141312]"
            title="Ver todas las tribus"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#C84B31] transition-transform" />
            <span className="hidden sm:inline">Tribus</span>
          </button>

          {/* Centro: Selector de Grupo */}
          <div className="relative flex-1 flex items-center justify-center min-w-0">
            <button
              type="button"
              onClick={() => setShowCrewDropdown(prev => !prev)}
              className={`px-3 py-1.5 rounded-xl border transition-all flex items-center gap-2.5 group max-w-[220px] sm:max-w-md mx-auto active:scale-95 shadow-xs ${
                showCrewDropdown ? 'bg-white border-[#141312] shadow-sm' : 'bg-white border-[#E5DFD5] hover:border-[#141312]'
              }`}
            >
              {activeTribu.coverImage && (
                <div className="w-5 h-5 rounded-md overflow-hidden border border-[#E5DFD5] shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={activeTribu.coverImage} 
                    alt={activeTribu.name} 
                    className="w-full h-full object-cover" 
                  />
                </div>
              )}
              <span className="font-display font-semibold text-sm sm:text-base text-[#141312] truncate">
                {activeTribu.name}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-[#C84B31] shrink-0 transition-transform duration-200 ${showCrewDropdown ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown selector de Tribus */}
            {showCrewDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity" 
                  onClick={() => setShowCrewDropdown(false)} 
                />
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-80 sm:w-96 bg-white border border-[#E5DFD5] rounded-2xl shadow-2xl z-50 p-4 space-y-3 animate-in fade-in zoom-in-95 duration-150">
                  
                  {/* Notch pointer */}
                  <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-white border-t border-l border-[#E5DFD5]" />
                  
                  {/* Header */}
                  {(() => {
                    const validCrews = myCrews;
                    return (
                      <>
                        <div className="px-1 flex items-center justify-between border-b border-[#E5DFD5] pb-2.5">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#C84B31]" />
                            <span className="text-xs font-sans font-semibold text-[#141312]  ">Tus Clubs &amp; Tribus</span>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FAF8F5] text-stone-600 border border-[#E5DFD5] font-bold">
                            {validCrews.length} {validCrews.length === 1 ? 'grupo' : 'grupos'}
                          </span>
                        </div>

                        {/* Crew List */}
                        <div className="max-h-64 overflow-y-auto space-y-1 py-1 pr-1">
                          {validCrews.map(c => {
                            const isCurrent = c.id === activeTribu.id;
                            const initials = c.name
                              .split(' ')
                              .map(w => w[0])
                              .filter(Boolean)
                              .slice(0, 2)
                              .join('')
                              .toUpperCase();

                            return (
                              <button
                                key={c.id}
                                onClick={() => {
                                  setSelectedTribuId(c.id);
                                  setShowCrewDropdown(false);
                                }}
                                className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center gap-3 ${
                                  isCurrent 
                                    ? 'bg-[#FAF8F5] border border-[#141312] text-[#141312] shadow-xs' 
                                    : 'hover:bg-[#FAF8F5] text-stone-600 hover:text-[#141312] border border-transparent'
                                }`}
                              >
                                <div className={`w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center shrink-0 border transition ${
                                  isCurrent 
                                    ? 'border-[#141312] ring-1 ring-[#141312] shadow-xs' 
                                    : 'border-[#E5DFD5] bg-[#FAF8F5]'
                                }`}>
                                  {c.coverImage ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img 
                                      src={c.coverImage} 
                                      alt={c.name} 
                                      className="w-full h-full object-cover" 
                                    />
                                  ) : (
                                    <span className={`font-sans font-bold text-xs ${isCurrent ? 'text-[#C84B31]' : 'text-stone-500'}`}>
                                      {initials || 'TR'}
                                    </span>
                                  )}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <p className="font-sans font-bold text-sm text-[#141312] truncate">{c.name}</p>
                                  {(() => {
                                    const memberCount = (c.members || []).filter(m => m.userId !== 'user-patricio').length;
                                    return (
                                      <p className="text-xs font-sans text-stone-500 truncate mt-0.5">
                                        {c.baseCity} • {memberCount} {memberCount === 1 ? 'piloto' : 'pilotos'}
                                      </p>
                                    );
                                  })()}
                                </div>

                                {isCurrent ? (
                                  <div className="w-5 h-5 rounded-full bg-[#141312] flex items-center justify-center shrink-0 shadow-xs">
                                    <Check className="w-3 h-3 text-white stroke-[3]" />
                                  </div>
                                ) : (
                                  <span className="text-[11px] font-sans font-bold text-stone-400 ">Entrar</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}

                  {/* Actions */}
                  <div className="pt-2 border-t border-[#E5DFD5] space-y-1">
                    {activeTribu.whatsappGroupUrl ? (
                      <a
                        href={activeTribu.whatsappGroupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-sans font-bold text-[#25D366] hover:bg-[#25D366]/10 flex items-center gap-2.5 transition"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                        <span>Abrir grupo de WhatsApp</span>
                      </a>
                    ) : (
                      <button
                        onClick={() => {
                          setShowCrewDropdown(false);
                          handleOpenEditCrew();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-sans font-bold text-[#25D366] hover:bg-[#25D366]/10 flex items-center gap-2.5 transition"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                        <span>Conectar grupo de WhatsApp</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowCrewDropdown(false);
                        handleOpenEditCrew();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs text-stone-600 hover:text-[#141312] hover:bg-[#FAF8F5] flex items-center gap-2.5 transition cursor-pointer font-sans font-bold  "
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#C84B31]" />
                      <span>Editar grupo</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowCrewDropdown(false);
                        handleShareCrewWithCode();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs text-stone-600 hover:text-[#141312] hover:bg-[#FAF8F5] flex items-center gap-2.5 transition cursor-pointer font-sans font-bold  "
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#C84B31]" />
                      <span>Compartir clave ({activeTribu.inviteCode})</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowCrewDropdown(false);
                        onOpenCreateCrew();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-sans font-bold text-[#141312] hover:bg-[#FAF8F5] flex items-center gap-2.5 transition"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#C84B31]" />
                      <span>Crear nuevo grupo</span>
                    </button>

                    {/* Eliminar grupo (Solo creador) o Salirse (Miembros) */}
                    {(activeTribu.creatorId === currentUser.id ||
                      currentUser.handle === '@patricio' ||
                      activeTribu.members[0]?.userId === currentUser.id ||
                      (activeTribu.members.length === 1 && activeTribu.members[0]?.userId === currentUser.id)) ? (
                      <button
                        onClick={() => {
                          setShowCrewDropdown(false);
                          handleDeleteCrew();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-sans font-bold text-[#E6332A] hover:bg-[#E6332A]/10 flex items-center gap-2.5 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[#E6332A]" />
                        <span>Eliminar grupo</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setShowCrewDropdown(false);
                          handleLeaveCrew();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-sans font-bold text-[#E6332A] hover:bg-[#E6332A]/10 flex items-center gap-2.5 transition cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 text-[#E6332A]" />
                        <span>Salirse del grupo</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Derecha: Acciones Compactas */}
          <div className="relative flex items-center gap-1.5 shrink-0">
            {/* Editar grupo */}
            <button
              type="button"
              onClick={handleOpenEditCrew}
              title="Editar grupo"
              className="p-2 rounded-xl border border-[#E5DFD5] bg-white text-stone-600 hover:text-[#141312] hover:border-[#141312] transition shrink-0 cursor-pointer shadow-xs active:scale-90"
            >
              <Pencil className="w-4 h-4" />
            </button>

            {/* Compartir grupo */}
            <button
              type="button"
              onClick={handleShareCrewWithCode}
              title={`Compartir clave ${activeTribu.inviteCode}`}
              className={`p-2 rounded-xl border transition shrink-0 cursor-pointer shadow-xs active:scale-90 ${
                copiedCrewShare 
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-300' 
                  : 'text-stone-600 hover:text-[#141312] bg-white border-[#E5DFD5] hover:border-[#141312]'
              }`}
            >
              {copiedCrewShare ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>

            {/* WhatsApp Icon */}
            <button
              type="button"
              onClick={handleWhatsAppHeaderClick}
              className={`p-2 rounded-xl border transition shrink-0 cursor-pointer shadow-xs active:scale-90 relative ${
                activeTribu.whatsappGroupUrl
                  ? 'bg-emerald-50 hover:bg-emerald-100/80 border-emerald-300 text-emerald-700'
                  : 'bg-white hover:bg-[#FAF8F5] border-[#E5DFD5] text-stone-400 hover:text-stone-600'
              }`}
              title={activeTribu.whatsappGroupUrl ? 'Abrir grupo de WhatsApp' : 'Sin enlace de WhatsApp'}
            >
              <WhatsAppIcon className={`w-4 h-4 ${activeTribu.whatsappGroupUrl ? 'text-emerald-600' : 'text-stone-400'}`} />
            </button>

            {/* Eliminar (solo creador) o Salirse (miembro) */}
            {activeTribu.creatorId === currentUser.id ? (
              <button
                type="button"
                onClick={() => handleDeleteCrew()}
                title="Eliminar este grupo"
                className="p-2 rounded-xl border border-red-200 bg-white text-[#E6332A] hover:bg-red-50 hover:border-red-400 transition shrink-0 cursor-pointer shadow-xs active:scale-90"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleLeaveCrew()}
                title="Salirse del grupo"
                className="p-2 rounded-xl border border-stone-200 bg-white text-stone-500 hover:text-[#E6332A] hover:bg-red-50 hover:border-red-300 transition shrink-0 cursor-pointer shadow-xs active:scale-90"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}

            {/* Mini Aviso: Sin enlace de WhatsApp vinculado */}
            {showWhatsappMissingNotice && (
              <div className="absolute top-full right-0 mt-2 z-50 w-72 p-4 bg-white border border-[#E5DFD5] rounded-2xl shadow-2xl animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#FAF8F5] border border-[#E5DFD5] flex items-center justify-center shrink-0 mt-0.5">
                    <WhatsAppIcon className="w-3.5 h-3.5 text-stone-400" />
                  </div>
                  <div className="space-y-1 min-w-0 flex-1 text-left">
                    <h5 className="text-xs font-sans font-semibold text-[#141312]  ">
                      Sin WhatsApp
                    </h5>
                    <p className="text-xs text-stone-500 font-sans leading-relaxed">
                      Este grupo aún no tiene enlace de WhatsApp vinculado.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowWhatsappMissingNotice(false);
                        handleOpenEditCrew();
                      }}
                      className="text-xs font-sans font-bold text-[#C84B31] hover:underline pt-0.5 block cursor-pointer  "
                    >
                      Vincular en Ajustes ✏️ →
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWhatsappMissingNotice(false)}
                    className="text-stone-400 hover:text-[#141312] p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Segmented Tabs (Minimal, Clean & Deus Aesthetic: Próximas Rutas, Pilotos, Historial) */}
        <div className="flex items-center justify-center pt-2">
          <div className="w-full sm:w-auto inline-flex p-1 bg-[#FAF8F5] border border-[#DDD7CB] rounded-2xl gap-1 shadow-xs">
            <button
              onClick={() => setActiveTribuTab('proximas')}
              className={`flex-1 sm:flex-initial px-5 sm:px-6 py-2 text-xs font-sans font-semibold transition rounded-xl flex items-center justify-center gap-1.5 ${
                activeTribuTab === 'proximas'
                  ? 'bg-[#141312] text-white shadow-md'
                  : 'text-stone-600 hover:text-[#141312] hover:bg-[#F2EDE4]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Próximas rutas</span>
            </button>
            <button
              onClick={() => setActiveTribuTab('pilotos')}
              className={`flex-1 sm:flex-initial px-5 sm:px-6 py-2 text-xs font-sans font-semibold transition rounded-xl flex items-center justify-center gap-1.5 ${
                activeTribuTab === 'pilotos'
                  ? 'bg-[#141312] text-white shadow-md'
                  : 'text-stone-600 hover:text-[#141312] hover:bg-[#F2EDE4]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Pilotos ({(activeTribu.members || []).filter(m => m.userId !== 'user-patricio').length})</span>
            </button>
            <button
              onClick={() => setActiveTribuTab('historial')}
              className={`flex-1 sm:flex-initial px-5 sm:px-6 py-2 text-xs font-sans font-semibold transition rounded-xl flex items-center justify-center gap-1.5 ${
                activeTribuTab === 'historial'
                  ? 'bg-[#141312] text-white shadow-md'
                  : 'text-stone-600 hover:text-[#141312] hover:bg-[#F2EDE4]'
              }`}
            >
              <Map className="w-3.5 h-3.5" />
              <span>Historial ({completeHistoryRoutes.length})</span>
            </button>
          </div>
        </div>

      </div>

      {/* =================================================================== */}
      {/* 1. VISTA SUTIL DE PRÓXIMAS RODADAS CONFIRMADAS                      */}
      {/* (Solo en pestaña Próximas Rutas)                                    */}
      {/* =================================================================== */}
      {activeTribuTab === 'proximas' && (confirmedRodadas.length === 0 ? null : confirmedRodadas.length === 1 ? (
        /* Caso 1: Una sola rodada confirmada -> Hero Card cinematográfica */
        (() => {
          const confRodada = confirmedRodadas[0];
          const isPastRodada = Boolean(
            (confRodada.endDate && new Date(confRodada.endDate + 'T23:59:59') < new Date()) ||
            (!confRodada.endDate && confRodada.startDate && new Date(confRodada.startDate + 'T23:59:59') < new Date())
          );
          const confWinning = routeProposals.find(p => p.rodadaId === confRodada.id && p.id === confRodada.winningRouteId) 
            || routeProposals.find(p => p.rodadaId === confRodada.id);
          const confAttendees = (confRodada.attendees || [])
            .filter(a => a.status === 'confirmado')
            .map(a => {
              const u = users?.find(user => user.id === a.userId);
              return {
                userId: a.userId,
                userName: u?.name || (a.userId === currentUser.id ? currentUser.name : a.userId),
                userAvatar: u?.avatar || (a.userId === currentUser.id ? currentUser.avatar : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200')
              };
            });
          const confCount = confAttendees.length;
          const userAtt = confRodada.attendees.find(a => a.userId === currentUser.id);
          const userRsvpStatus = userAtt ? userAtt.status : null;

          return (
            <div 
              onClick={() => {
                setSelectedConfirmedRodadaForPlan(confRodada);
                setShowPlanCardModal(true);
              }}
              className="group relative border border-[#1A1918]/10 bg-[#FAF6ED] transition-all duration-300 cursor-pointer shadow-sm hover:shadow-md p-4 sm:p-7 rounded-[24px] sm:rounded-[28px]"
              title="Click para ver el plan completo de la rodada"
            >
              {/* Ticket Top Strip Accent */}
              <div className="absolute top-0 left-0 right-0 h-1.5 sm:h-2 bg-[#E6332A] border-b border-[#1A1918]/10 rounded-t-[22px] sm:rounded-t-[26px]" />

              {/* Content Container: Editorial Risograph Ticket Layout */}
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5 pt-1.5 sm:pt-2">
                
                {/* Left side: Badge + Destination + Metrics */}
                <div className="space-y-3 min-w-0">
                  {/* Past Date Notice */}
                  {isPastRodada && (
                    <div 
                      onClick={(e) => e.stopPropagation()}
                      className="p-2.5 bg-[#F7B32B]/25 border border-[#1A1918]/10 rounded-xl flex items-center justify-between gap-2 shadow-sm"
                    >
                      <span className="text-[11px] font-mono font-bold text-[#1A1918] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#E6332A] shrink-0" />
                        <span>Fecha concluida. ¿Ya rodaron esta ruta?</span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          completeRodada(confRodada.id);
                          setActiveTribuTab('historial');
                          setNotificationToast('¡Rodada archivada en el Historial!');
                          setTimeout(() => setNotificationToast(null), 3000);
                        }}
                        className="px-2.5 py-1 bg-[#1A1918] hover:bg-black text-[#FAF6ED] text-[10px] font-sans font-semibold uppercase rounded-lg border border-[#1A1918]/10 shadow-sm cursor-pointer"
                      >
                        Archivar al Historial ✓
                      </button>
                    </div>
                  )}

                  {/* Status & Date Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] font-sans uppercase font-semibold px-2.5 py-1 bg-[#1A1918] text-[#FAF6ED] border border-[#1A1918]/10 tracking-widest rounded-lg shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F7B32B] animate-pulse" />
                      Ruta confirmada
                    </span>

                    <span className="text-[11px] sm:text-xs font-mono text-[#1A1918] font-bold inline-flex items-center gap-1.5 bg-white px-2.5 py-1 border border-[#1A1918]/10 rounded-lg shadow-sm">
                      <Calendar className="w-3.5 h-3.5 text-[#E6332A]" />
                      <span>{formatHumanDate(confRodada.startDate, confRodada.endDate, true)}</span>
                    </span>
                  </div>

                  {/* Destination & Description */}
                  <div className="flex items-start gap-2 pt-0.5">
                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-[#E6332A] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-2xl font-display font-semibold text-[#1A1918] group-hover:text-[#E6332A] transition tracking-tight leading-snug break-words">
                        {confWinning ? confWinning.destination : confRodada.title}
                      </h3>
                      {(confWinning?.title || confRodada.subtitle) && (
                        <p className="text-xs sm:text-sm font-sans text-[#1A1918]/70 font-medium mt-0.5 leading-snug">
                          {confWinning?.title || confRodada.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Compact Metrics Row */}
                  <div className="flex items-center gap-2 text-xs font-sans font-semibold flex-wrap pt-0.5">
                    {confWinning && (
                      <span className="px-2.5 py-1 bg-[#F4EEDB] border border-[#1A1918]/10 text-[#1A1918] font-mono rounded-lg shadow-sm">
                        {confWinning.totalKm} km
                      </span>
                    )}
                    {confWinning && (
                      <span className="px-2.5 py-1 bg-[#F4EEDB] border border-[#1A1918]/10 text-[#E06423] flex items-center gap-1 rounded-lg shadow-sm">
                        <Mountain className="w-3.5 h-3.5 text-[#E06423] shrink-0" />
                        <span>{confWinning.offroadPercentage}% tierra</span>
                      </span>
                    )}
                    {confWinning?.difficulty && (
                      <span className="px-2.5 py-1 bg-white border border-[#1A1918]/10 text-[#1A1918] rounded-lg shadow-sm">
                        {confWinning.difficulty}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right side: Action Bar & Pilots */}
                <div className="pt-3 sm:pt-4 md:pt-0 border-t md:border-t-0 border-[#1A1918]/15 md:border-transparent flex flex-wrap items-center justify-between md:justify-end gap-2.5 sm:gap-3 shrink-0">
                  {/* Attendees (Only rendered when there are confirmed pilots) */}
                  {confCount > 0 && (
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex -space-x-1.5 overflow-hidden">
                        {confAttendees.slice(0, 3).map((att, i) => (
                          <img 
                            key={att.userId + i}
                            src={att.userAvatar} 
                            alt={att.userName} 
                            title={att.userName}
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg border border-[#1A1918]/10 object-cover shadow-xs" 
                          />
                        ))}
                      </div>
                      <span className="text-xs font-sans text-[#1A1918] font-medium whitespace-nowrap">
                        <strong className="text-[#1A1918] font-mono font-bold">{confCount}</strong> {confCount === 1 ? 'piloto' : 'pilotos'}
                      </span>
                    </div>
                  )}

                  {/* Actions Group (Buttons Row) */}
                  <div className="flex items-center gap-2 shrink-0 ml-auto md:ml-0">
                    {/* Tactical RSVP Selector Button */}
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRsvpDropdownOpenRodadaId(prev => prev === confRodada.id ? null : confRodada.id);
                        }}
                        className={`px-3 py-2 font-sans text-[11px] sm:text-xs font-semibold transition rounded-xl flex items-center gap-1.5 border border-[#1A1918]/10 shadow-sm active:shadow-none select-none cursor-pointer ${
                          userRsvpStatus === 'confirmado'
                            ? 'bg-[#1A1918] text-[#FAF6ED] hover:bg-black'
                            : userRsvpStatus === 'por_confirmar' || userRsvpStatus === 'interesado'
                            ? 'bg-[#F7B32B] text-[#1A1918]'
                            : userRsvpStatus === 'no_asistire'
                            ? 'bg-[#E6332A] text-white'
                            : 'bg-[#F7B32B] text-[#1A1918]'
                        }`}
                        title="Toca para cambiar tu asistencia"
                      >
                        {userRsvpStatus === 'confirmado' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#F7B32B] shrink-0" />
                            <span>Asistiré</span>
                          </>
                        ) : userRsvpStatus === 'por_confirmar' || userRsvpStatus === 'interesado' ? (
                          <>
                            <HelpCircle className="w-3.5 h-3.5 text-[#1A1918] shrink-0" />
                            <span>Por confirmar</span>
                          </>
                        ) : userRsvpStatus === 'no_asistire' ? (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-white shrink-0" />
                            <span>No iré</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3.5 h-3.5 text-[#1A1918] shrink-0" />
                            <span>¿Asistirás?</span>
                          </>
                        )}
                        <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${rsvpDropdownOpenRodadaId === confRodada.id ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Modal / Dialog for RSVP */}
                      {rsvpDropdownOpenRodadaId === confRodada.id && (
                        <div 
                          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRsvpDropdownOpenRodadaId(null);
                          }}
                        >
                          <div 
                            className="relative w-full max-w-sm bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl shadow-sm p-4 space-y-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-start justify-between border-b border-[#1A1918]/10 pb-2.5">
                              <div>
                                <span className="text-[10px] font-sans uppercase tracking-widest text-[#1A1918]/60 font-semibold block">
                                  Tu asistencia al convoy
                                </span>
                                <h4 className="text-sm font-sans font-semibold text-[#1A1918] leading-tight line-clamp-1 mt-0.5">
                                  {confWinning ? confWinning.destination : confRodada.title}
                                </h4>
                              </div>
                              <button
                                type="button"
                                onClick={() => setRsvpDropdownOpenRodadaId(null)}
                                className="p-1 rounded-lg border border-[#1A1918]/10 bg-white text-[#1A1918] hover:bg-stone-100 transition cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="space-y-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  rsvpRodada(confRodada.id, userBikes[0]?.id || 'moto-default', 'confirmado');
                                  if (userRsvpStatus !== 'confirmado') {
                                    confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
                                  }
                                  setRsvpDropdownOpenRodadaId(null);
                                }}
                                className={`w-full p-3 text-left transition rounded-xl flex items-start gap-3 border border-[#1A1918]/10 shadow-sm active:shadow-none cursor-pointer ${
                                  userRsvpStatus === 'confirmado'
                                    ? 'bg-[#1A1918] text-[#FAF6ED]'
                                    : 'bg-[#F4EEDB] hover:bg-white text-[#1A1918]'
                                }`}
                              >
                                <div className={`w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 ${
                                  userRsvpStatus === 'confirmado' ? 'text-[#F7B32B]' : 'text-[#1A1918]'
                                }`}>
                                  <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between">
                                    <span className={`text-xs font-sans font-semibold ${
                                      userRsvpStatus === 'confirmado' ? 'text-[#FAF6ED]' : 'text-[#1A1918]'
                                    }`}>
                                      ¡Sí, asistiré!
                                    </span>
                                    {userRsvpStatus === 'confirmado' && (
                                      <span className="text-[9px] font-sans font-semibold text-[#F7B32B] uppercase">Confirmado</span>
                                    )}
                                  </div>
                                  <span className={`text-[11px] block leading-tight mt-0.5 font-sans ${
                                    userRsvpStatus === 'confirmado' ? 'text-[#FAF6ED]/75' : 'text-[#1A1918]/70'
                                  }`}>
                                    Formas parte del convoy oficial de la rodada
                                  </span>
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  rsvpRodada(confRodada.id, userBikes[0]?.id || 'moto-default', 'por_confirmar');
                                  setRsvpDropdownOpenRodadaId(null);
                                }}
                                className={`w-full p-3 text-left transition rounded-xl flex items-start gap-3 border border-[#1A1918]/10 shadow-sm active:shadow-none cursor-pointer ${
                                  userRsvpStatus === 'por_confirmar' || userRsvpStatus === 'interesado'
                                    ? 'bg-[#F7B32B] text-[#1A1918]'
                                    : 'bg-[#F4EEDB] hover:bg-white text-[#1A1918]'
                                }`}
                              >
                                <div className="w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 text-[#1A1918]">
                                  <HelpCircle className="w-5 h-5 stroke-[2.5]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-sans font-semibold text-[#1A1918]">
                                      Por confirmar
                                    </span>
                                    {(userRsvpStatus === 'por_confirmar' || userRsvpStatus === 'interesado') && (
                                      <span className="text-[9px] font-sans font-semibold text-[#1A1918] uppercase">Seleccionado</span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-[#1A1918]/70 block leading-tight mt-0.5 font-sans">
                                    Interesado, pendiente de agenda o clima
                                  </span>
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  rsvpRodada(confRodada.id, userBikes[0]?.id || 'moto-default', 'no_asistire');
                                  setRsvpDropdownOpenRodadaId(null);
                                }}
                                className={`w-full p-3 text-left transition rounded-xl flex items-start gap-3 border border-[#1A1918]/10 shadow-sm active:shadow-none cursor-pointer ${
                                  userRsvpStatus === 'no_asistire'
                                    ? 'bg-[#E6332A] text-white'
                                    : 'bg-[#F4EEDB] hover:bg-white text-[#1A1918]'
                                }`}
                              >
                                <div className={`w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 ${
                                  userRsvpStatus === 'no_asistire' ? 'text-white' : 'text-[#E6332A]'
                                }`}>
                                  <XCircle className="w-5 h-5 stroke-[2.5]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between">
                                    <span className={`text-xs font-sans font-semibold ${
                                      userRsvpStatus === 'no_asistire' ? 'text-white' : 'text-[#1A1918]'
                                    }`}>
                                      No asistiré
                                    </span>
                                    {userRsvpStatus === 'no_asistire' && (
                                      <span className="text-[9px] font-sans font-semibold text-white uppercase">Seleccionado</span>
                                    )}
                                  </div>
                                  <span className={`text-[11px] block leading-tight mt-0.5 font-sans ${
                                    userRsvpStatus === 'no_asistire' ? 'text-white/85' : 'text-[#1A1918]/70'
                                  }`}>
                                    No podré rodar en esta fecha
                                  </span>
                                </div>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Ya Rodamos esta Ruta (Archivar al Historial) */}
                    {isCreatorOrAdmin && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`¿Confirmas que ya rodaron "${confWinning?.destination || confRodada.title}"?\n\n• Se guardará en la pestaña "Historial" con su track GPS y detalles.\n• Se liberará la convocatoria para planear la siguiente rodada.`)) {
                            completeRodada(confRodada.id);
                            setActiveTribuTab('historial');
                            setNotificationToast('¡Rodada completada y guardada con éxito en el Historial!');
                            setTimeout(() => setNotificationToast(null), 4000);
                          }
                        }}
                        className="flex items-center gap-1.5 text-[11px] sm:text-xs font-sans font-semibold text-white px-3 py-2 bg-emerald-600 hover:bg-emerald-700 transition-all rounded-xl border border-[#1A1918]/10 shadow-sm active:shadow-none shrink-0 cursor-pointer"
                        title="Marcar rodada como completada y guardar en Historial"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Ya la rodamos</span>
                      </button>
                    )}

                    {/* Iniciar Grabación en Vivo de esta Rodada */}
                    {onOpenRecordRoute && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenRecordRoute();
                        }}
                        className="flex items-center gap-1.5 text-[11px] sm:text-xs font-sans font-semibold text-white px-3 py-2 bg-[#E6332A] hover:bg-[#d02c24] transition-all rounded-xl border border-[#1A1918]/10 shadow-sm active:shadow-none shrink-0 cursor-pointer"
                        title="Empezar a rodar y grabar esta ruta en vivo con GPS"
                      >
                        <Play className="w-3 h-3 fill-current text-[#F7B32B]" />
                        <span>Grabar</span>
                      </button>
                    )}

                    {confWinning && (confWinning.proposedByUserId === currentUser.id || confWinning.proposedByName?.toLowerCase().trim() === currentUser.name?.toLowerCase().trim() || currentUser.handle === '@patricio' || isCreatorOrAdmin) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingProposal(confWinning);
                        }}
                        className="p-2 bg-[#FAF6ED] hover:bg-[#F7B32B] text-[#1A1918] border border-[#1A1918]/10 rounded-xl transition shadow-sm active:shadow-none"
                        title="Editar la ruta confirmada"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {isCreatorOrAdmin && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          unlockWinningRoute(confRodada.id);
                        }}
                        className="text-[10px] font-sans font-bold text-stone-400 hover:text-[#C84B31] uppercase px-1 transition"
                        title="Reabrir debate"
                      >
                        Reabrir
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </div>
          );
        })()
      ) : (
        /* Caso 2: Varias rodadas confirmadas -> Cuadros con cover de foto */
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-sans font-semibold text-sm text-earth">
              Próximas Rodadas Confirmadas ({confirmedRodadas.length})
            </h3>
            <span className="text-[10px] text-ash font-mono hidden sm:inline">
              Haz clic para ver el plan completo
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {confirmedRodadas.map(rodada => {
              const winning = routeProposals.find(p => p.rodadaId === rodada.id && p.id === rodada.winningRouteId) 
                || routeProposals.find(p => p.rodadaId === rodada.id);
              const attendees = (rodada.attendees || []).filter(a => a.status === 'confirmado');

              return (
                <div
                  key={rodada.id}
                  onClick={() => {
                    setSelectedConfirmedRodadaForPlan(rodada);
                    setShowPlanCardModal(true);
                  }}
                  className="group relative overflow-hidden bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-3 shadow-sm hover:shadow-md "
                  title="Click para ver la tarjeta del plan"
                >
                  {/* Background Tactical Topographic & GPS Vector Pattern */}
                  {winning && (
                    <div className="absolute inset-0 z-0 pointer-events-none opacity-25 group-hover:opacity-40 transition-opacity duration-300 overflow-hidden">
                      <RouteTacticalMapCard
                        proposal={winning}
                        isWinner={true}
                        className="w-full h-full scale-110 pointer-events-none"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#FAF6ED] via-[#FAF6ED]/70 to-transparent" />
                    </div>
                  )}

                  <div className="relative z-10 space-y-2">
                    {/* Fecha + Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-[#1A1918]">
                        {formatHumanDate(rodada.startDate, rodada.endDate, true)}
                      </span>
                      <span className="text-[9px] font-mono uppercase font-semibold px-2 py-0.5 bg-emerald-100 border border-[#1A1918]/10 text-emerald-900 rounded shadow-sm">
                        Confirmada
                      </span>
                    </div>

                    {/* Destino */}
                    <div className="flex items-start gap-1.5 pt-1">
                      <MapPin className="w-4 h-4 text-[#E6332A] shrink-0 mt-0.5" />
                      <h4 className="text-sm sm:text-base font-display font-semibold text-[#1A1918] group-hover:text-[#E6332A] transition-colors leading-snug break-words line-clamp-2">
                        {winning ? winning.destination : rodada.title}
                      </h4>
                    </div>
                  </div>

                  {/* Asistentes & Ver Plan */}
                  <div className="relative z-10 flex items-center justify-between pt-2.5 border-t border-[#1A1918]/15 text-xs font-mono">
                    <div className="flex items-center gap-1.5 text-[#1A1918]/80 font-bold">
                      <Users className="w-3.5 h-3.5 text-[#E6332A]" />
                      <span className="text-[#1A1918] font-semibold">{attendees.length}</span>
                      <span>{attendees.length === 1 ? 'asistente' : 'asistentes'}</span>
                    </div>
                    <span className="text-[#1A1918] text-[11px] font-sans font-semibold group-hover:text-[#E6332A] transition-all flex items-center gap-0.5">
                      Ver plan <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* =================================================================== */}
      {/* 2. TAB: PILOTOS & GARAJE DE LA TRIBU                                */}
      {/* =================================================================== */}
      {activeTribuTab === 'pilotos' && (() => {
        const nextConfirmedRide = confirmedRodadas[0];
        const tribeMembers = (activeTribu.members || []).filter(m => m.userId !== 'user-patricio');

        const q = pilotSearchQuery.trim().toLowerCase();

        // 1. Pilotos dentro de la tribu que coinciden con la búsqueda
        const filteredMembers = tribeMembers.filter(member => {
          if (!q) return true;
          const u = users.find(user => user.id === member.userId);
          const bike = motorcycles?.find(m => m.userId === member.userId);
          const nameMatch = (u?.name || member.userId).toLowerCase().includes(q);
          const handleMatch = (u?.handle || '').toLowerCase().includes(q);
          const motoMatch = bike ? `${bike.brand} ${bike.model}`.toLowerCase().includes(q) : false;
          return nameMatch || handleMatch || motoMatch;
        });

        // 2. Pilotos de la comunidad NAO que NO están en la tribu y coinciden con la búsqueda
        const tribeMemberIds = new Set(tribeMembers.map(m => m.userId));
        const communityMatches = q ? users.filter(u => {
          if (tribeMemberIds.has(u.id)) return false;
          if (u.id === 'user-patricio' || u.handle === '@patomartin') return false;
          const bike = motorcycles?.find(m => m.userId === u.id);
          const nameMatch = (u.name || '').toLowerCase().includes(q);
          const handleMatch = (u.handle || '').toLowerCase().includes(q);
          const motoMatch = bike ? `${bike.brand} ${bike.model}`.toLowerCase().includes(q) : false;
          return nameMatch || handleMatch || motoMatch;
        }) : [];

        return (
          <div className="space-y-6 font-sans">
            {/* Header & Quick Action Toolbar (Risograph Paddock Look) */}
            <div className="bg-[#FAF6ED] border border-[#1A1918]/10 rounded-[26px] p-6 sm:p-7 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1A1918]/10 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono tracking-[0.2em] text-[#E6332A] uppercase font-semibold">
                      PADDOCK &amp; ESCUDERÍA
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-2xl sm:text-3xl text-[#1A1918] flex items-center gap-2.5">
                    <span>Roster de pilotos</span>
                    <span className="text-xs font-mono font-semibold px-2.5 py-0.5 bg-[#F4EEDB] border border-[#1A1918]/10 text-[#1A1918] rounded-md shadow-sm">
                      {tribeMembers.length}
                    </span>
                  </h3>
                  <p className="text-xs font-sans text-[#1A1918]/70 mt-0.5 font-medium">
                    {tribeMembers.length} {tribeMembers.length === 1 ? 'piloto activo' : 'pilotos activos'} en la tribu
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {activeTribu.whatsappGroupUrl ? (
                    <a
                      href={activeTribu.whatsappGroupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-[#FAF6ED] hover:bg-[#F4EEDB] border border-[#1A1918]/10 text-emerald-700 text-xs font-sans font-semibold flex items-center gap-1.5 transition rounded-xl shadow-sm active:shadow-none"
                      title="Abrir chat grupal en WhatsApp"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp</span>
                      <ExternalLink className="w-3 h-3 opacity-70" />
                    </a>
                  ) : (
                    <button
                      onClick={handleOpenEditCrew}
                      className="px-3.5 py-2 bg-[#FAF6ED] hover:bg-[#F4EEDB] border border-[#1A1918]/10 text-[#1A1918] text-xs font-sans font-semibold flex items-center gap-1.5 transition rounded-xl shadow-sm active:shadow-none cursor-pointer"
                      title="Vincular grupo de WhatsApp del club"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyNaoLink}
                    className="px-3.5 py-2 bg-[#FAF6ED] hover:bg-[#F4EEDB] border border-[#1A1918]/10 text-[#1A1918] text-xs font-sans font-semibold transition flex items-center gap-1.5 rounded-xl shadow-sm active:shadow-none cursor-pointer"
                    title="Copiar link de invitación al club"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{copiedNaoLink ? 'Copiado' : 'Link Club'}</span>
                  </button>

                  <button
                    onClick={() => setShowAddPilotModal(true)}
                    className="px-4 py-2 bg-[#E6332A] hover:bg-[#d02c24] text-white text-xs font-sans font-semibold flex items-center gap-1.5 transition rounded-xl border border-[#1A1918]/10 shadow-sm active:shadow-none cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Reclutar piloto</span>
                  </button>
                </div>
              </div>

              {/* Search Input with Instagram-Style Reactive Autocomplete */}
              <div className="pt-1 relative">
                <div className="relative w-full">
                  <Search className="w-3.5 h-3.5 text-[#1A1918]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={pilotSearchQuery}
                    onFocus={() => setShowPilotSearchDropdown(true)}
                    onChange={(e) => {
                      setPilotSearchQuery(e.target.value);
                      setShowPilotSearchDropdown(true);
                    }}
                    placeholder="Buscar piloto o máquina (ej. Jor, Jorge, Himalayan)..."
                    className="w-full pl-9 pr-9 py-2.5 text-xs font-mono bg-[#FAF6ED] border border-[#1A1918]/10 text-[#1A1918] placeholder-[#1A1918]/40 focus:outline-none focus:border-[#E6332A] rounded-xl shadow-sm"
                  />
                  {pilotSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setPilotSearchQuery('');
                        setShowPilotSearchDropdown(false);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1A1918]/40 hover:text-[#1A1918] text-xs font-mono cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Floating Autocomplete Dropdown (Instagram Style) */}
                {showPilotSearchDropdown && q.length >= 1 && (
                  <>
                    <div 
                      className="fixed inset-0 z-30" 
                      onClick={() => setShowPilotSearchDropdown(false)} 
                    />
                    <div className="absolute top-full left-0 right-0 mt-2 bg-[#FAF6ED] border border-[#1A1918]/15 rounded-2xl shadow-xl z-40 overflow-hidden divide-y divide-[#1A1918]/10 max-h-96 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                      
                      {/* Grupo 1: En esta Tribu */}
                      {filteredMembers.length > 0 && (
                        <div className="p-2 space-y-1">
                          <div className="px-2.5 py-1 text-[10px] font-mono text-[#1A1918]/50 uppercase tracking-wider font-bold">
                            En {activeTribu.name} ({filteredMembers.length})
                          </div>
                          {filteredMembers.slice(0, 5).map(member => {
                            const u = users.find(user => user.id === member.userId);
                            const bike = motorcycles?.find(m => m.userId === member.userId);
                            const displayName = u ? (u.id === currentUser.id ? `${u.name} (Tú)` : u.name) : member.userId;
                            return (
                              <div
                                key={member.userId}
                                onClick={() => {
                                  openPilotProfileById(member.userId);
                                  setShowPilotSearchDropdown(false);
                                }}
                                className="flex items-center justify-between gap-3 p-2 hover:bg-[#F4EEDB] rounded-xl cursor-pointer transition group"
                              >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-[#FAF6ED] border border-[#1A1918]/10 shrink-0">
                                    {u?.avatar ? (
                                      <img src={u.avatar} alt={displayName} className="w-full h-full object-cover" />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center font-bold text-xs text-[#1A1918]">
                                        {member.userId.slice(0, 2).toUpperCase()}
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-sans font-semibold text-xs text-[#1A1918] group-hover:text-[#E6332A] truncate">
                                        {displayName}
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-mono text-[#1A1918]/60 truncate block">
                                      {u?.handle || '@piloto'} {bike ? `• ${bike.brand} ${bike.model}` : ''}
                                    </span>
                                  </div>
                                </div>
                                <span className="text-[10px] font-sans font-semibold text-[#1A1918]/60 group-hover:text-[#E6332A] shrink-0">
                                  Ver perfil →
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Grupo 2: En la Comunidad NAO */}
                      {communityMatches.length > 0 && (
                        <div className="p-2 space-y-1 bg-[#F4EEDB]/50">
                          <div className="px-2.5 py-1 text-[10px] font-mono text-[#E6332A] uppercase tracking-wider font-bold flex items-center justify-between">
                            <span>Pilotos en la Comunidad NAO ({communityMatches.length})</span>
                            <span className="text-[9px] font-sans text-[#1A1918]/60 normal-case">Disponibles para reclutar</span>
                          </div>
                          {communityMatches.slice(0, 6).map(u => {
                            const bike = motorcycles?.find(m => m.userId === u.id);
                            return (
                              <div
                                key={u.id}
                                className="flex items-center justify-between gap-3 p-2 hover:bg-[#F4EEDB] rounded-xl transition group"
                              >
                                <div 
                                  onClick={() => {
                                    openPilotProfileById(u.id);
                                    setShowPilotSearchDropdown(false);
                                  }}
                                  className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                                >
                                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-[#FAF6ED] border border-[#1A1918]/10 shrink-0">
                                    <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-sans font-semibold text-xs text-[#1A1918] group-hover:text-[#E6332A] truncate">
                                        {u.name}
                                      </span>
                                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 bg-[#FAF6ED] border border-[#1A1918]/10 rounded text-stone-600">
                                        Comunidad
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-mono text-[#1A1918]/60 truncate block">
                                      {u.handle} {bike ? `• ${bike.brand} ${bike.model}` : ''}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      addCrewMember(activeTribu.id, u.id, 'Rider');
                                      setNotificationToast(`${u.name} ha sido reclutado a ${activeTribu.name}.`);
                                      try { confetti({ particleCount: 25, spread: 60 }); } catch {}
                                      setTimeout(() => setNotificationToast(null), 4000);
                                    }}
                                    className="px-2.5 py-1 bg-[#E6332A] hover:bg-[#d02c24] text-white text-[10px] font-sans font-semibold rounded-lg shadow-xs flex items-center gap-1 cursor-pointer transition"
                                  >
                                    <UserPlus className="w-3 h-3" />
                                    <span>Reclutar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      openPilotProfileById(u.id);
                                      setShowPilotSearchDropdown(false);
                                    }}
                                    className="p-1 text-[#1A1918]/60 hover:text-[#1A1918] text-xs cursor-pointer"
                                    title="Ver perfil"
                                  >
                                    →
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* No results */}
                      {filteredMembers.length === 0 && communityMatches.length === 0 && (
                        <div className="p-4 text-center text-xs font-sans text-[#1A1918]/60">
                          No se encontraron pilotos con &ldquo;{pilotSearchQuery}&rdquo; en NAO.
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Pilot Cards Grid (Vintage Paddock Risograph Cards) */}
            {filteredMembers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMembers.map(member => {
                  const isCreator = member.userId === activeTribu.creatorId;
                  const u = users.find(user => user.id === member.userId);
                  const bike = motorcycles?.find(m => m.userId === member.userId);
                  const displayName = u ? (u.id === currentUser.id ? `${u.name} (Tú)` : u.name) : member.userId;
                  const avatar = u?.avatar;
                  const memberRsvp = nextConfirmedRide?.attendees?.find(a => a.userId === member.userId);

                  return (
                    <div 
                      key={member.userId}
                      onClick={() => openPilotProfileById(member.userId)}
                      className="p-5 bg-[#FAF6ED] hover:bg-[#F4EEDB] border border-[#1A1918]/10 rounded-[24px] transition-all cursor-pointer group flex flex-col justify-between relative shadow-sm hover:shadow-md  "
                    >
                      {/* Top: Avatar + Identity */}
                      <div className="space-y-3.5">
                        <div className="flex items-start gap-3.5">
                          {/* Avatar with Risograph border */}
                          <div className={`w-14 h-14 rounded-2xl overflow-hidden shrink-0 border border-[#1A1918]/10 bg-[#F4EEDB] relative shadow-sm ${
                            isCreator 
                              ? 'ring-2 ring-[#E6332A]' 
                              : ''
                          }`}>
                            {avatar ? (
                              <img src={avatar} alt={displayName} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center font-sans font-semibold text-[#1A1918] text-xs bg-[#F4EEDB]">
                                {member.userId.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </div>

                          {/* Identity Info */}
                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-sans font-semibold text-sm text-[#1A1918] group-hover:text-[#E6332A] transition truncate ">
                                {displayName}
                              </span>
                              {isCreator && (
                                <span className="text-[9px] font-sans uppercase tracking-widest font-semibold text-white bg-[#E6332A] px-1.5 py-0.5 rounded border border-[#1A1918]/10 shadow-sm">
                                  ADMIN
                                </span>
                              )}
                            </div>
                            
                            <span className="text-xs font-sans text-[#1A1918]/70 block truncate mt-0.5 font-medium">
                              {u?.handle || '@piloto'} {u?.location ? `• ${u.location}` : ''}
                            </span>

                            {u?.ridingLevel && (
                              <div className="mt-1.5">
                                <span className="text-[10px] font-sans font-bold text-[#1A1918]/70 bg-[#F4EEDB] border border-[#1A1918]/30 px-2 py-0.5 rounded-md inline-block">
                                  {u.ridingLevel}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Middle: Moto / Workshop plaque */}
                        <div className="bg-[#F4EEDB] border border-[#1A1918]/10 rounded-xl p-2.5 shadow-sm flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#FAF6ED] flex items-center justify-center shrink-0 border border-[#1A1918]/10">
                            <Bike className="w-4 h-4 text-[#E6332A]" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="font-sans font-semibold text-[#1A1918] block truncate text-xs  ">
                              {bike ? `${bike.brand} ${bike.model}` : 'Sin máquina registrada'}
                            </span>
                            {bike?.displacementCc ? (
                              <span className="text-[10px] font-mono text-[#1A1918]/70 block truncate font-bold">
                                {bike.displacementCc} cc {bike.type ? `• ${bike.type}` : ''}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Bottom: Next Rodada RSVP Status & Profile Action */}
                      <div className="mt-4 pt-3 border-t border-[#1A1918]/10 flex items-center justify-between text-xs">
                        {nextConfirmedRide ? (
                          <div className="flex items-center gap-1.5">
                            {memberRsvp?.status === 'confirmado' ? (
                              <span className="text-emerald-700 font-sans uppercase tracking-wider font-semibold flex items-center gap-1 text-[10px]">
                                <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                                <span>Asistirá</span>
                              </span>
                            ) : memberRsvp?.status === 'por_confirmar' || memberRsvp?.status === 'interesado' ? (
                              <span className="text-[#F7B32B] font-sans uppercase tracking-wider font-semibold flex items-center gap-1 text-[10px]">
                                <HelpCircle className="w-3 h-3 text-[#F7B32B] shrink-0" />
                                <span>Por confirmar</span>
                              </span>
                            ) : memberRsvp?.status === 'no_asistire' ? (
                              <span className="text-[#E6332A] font-sans uppercase tracking-wider font-semibold flex items-center gap-1 text-[10px]">
                                <XCircle className="w-3 h-3 text-[#E6332A] shrink-0" />
                                <span>No asistirá</span>
                              </span>
                            ) : (
                              <span className="text-[#1A1918]/50 text-[10px] font-sans font-medium">Sin confirmar</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#1A1918]/60 text-[10px] font-sans font-medium">Miembro activo</span>
                        )}

                        <span className="font-sans uppercase tracking-widest text-[10px] text-[#1A1918] group-hover:text-[#E6332A] flex items-center gap-1 ml-auto transition-transform font-semibold">
                          Ver perfil →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 border border-dashed border-[#1A1918]/10 bg-[#FAF6ED] rounded-[24px] text-center space-y-2">
                <p className="text-[#1A1918]/70 font-sans text-xs font-medium">No se encontraron pilotos en esta tribu con ese filtro.</p>
                <button
                  type="button"
                  onClick={() => setPilotSearchQuery('')}
                  className="text-xs font-sans text-[#E6332A] hover:underline font-semibold cursor-pointer"
                >
                  Limpiar búsqueda
                </button>
              </div>
            )}

            {/* Comunidad NAO results grid (Global matches outside the crew) */}
            {q.length >= 1 && communityMatches.length > 0 && (
              <div className="mt-8 pt-6 border-t border-[#1A1918]/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono tracking-[0.2em] text-[#E6332A] uppercase font-semibold">
                      PILOTOS EN LA COMUNIDAD NAO
                    </span>
                    <h4 className="font-display font-semibold text-lg sm:text-xl text-[#1A1918]">
                      Resultados globales fuera de la tribu ({communityMatches.length})
                    </h4>
                    <p className="text-xs font-sans text-[#1A1918]/70">
                      Coinciden con tu búsqueda. Puedes reclutarlos directamente a {activeTribu.name} o ver su dossier.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {communityMatches.map(u => {
                    const bike = motorcycles?.find(m => m.userId === u.id);
                    return (
                      <div
                        key={u.id}
                        className="p-5 bg-[#FAF6ED] border border-[#1A1918]/10 rounded-[24px] shadow-sm hover:shadow-md transition flex flex-col justify-between"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start gap-3.5">
                            <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 border border-[#1A1918]/10 bg-[#F4EEDB]">
                              <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h5 className="font-sans font-semibold text-sm text-[#1A1918] truncate">{u.name}</h5>
                              <span className="text-xs font-mono text-[#E6332A] block truncate">{u.handle}</span>
                              {u.location && (
                                <span className="text-[11px] font-sans text-[#1A1918]/60 block truncate mt-0.5">{u.location}</span>
                              )}
                            </div>
                          </div>

                          <div className="bg-[#F4EEDB] border border-[#1A1918]/10 rounded-xl p-2 flex items-center gap-2">
                            <Bike className="w-3.5 h-3.5 text-[#E6332A] shrink-0" />
                            <span className="font-sans text-xs text-[#1A1918] truncate font-medium">
                              {bike ? `${bike.brand} ${bike.model}` : 'Sin máquina registrada'}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#1A1918]/10 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openPilotProfileById(u.id)}
                            className="text-xs font-sans font-semibold text-[#1A1918] hover:text-[#E6332A] transition cursor-pointer"
                          >
                            Ver perfil →
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addCrewMember(activeTribu.id, u.id, 'Rider');
                              setNotificationToast(`${u.name} ha sido reclutado a ${activeTribu.name}.`);
                              try { confetti({ particleCount: 25, spread: 60 }); } catch {}
                              setTimeout(() => setNotificationToast(null), 4000);
                            }}
                            className="px-3 py-1.5 bg-[#E6332A] hover:bg-[#d02c24] text-white text-xs font-sans font-semibold rounded-xl border border-[#1A1918]/10 shadow-xs flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Reclutar</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* 3. CALENDARIO Y CONVOCATORIAS (DENTRO DE PESTAÑA PRÓXIMAS RUTAS)     */}
      {/* =================================================================== */}
      {activeTribuTab === 'proximas' && (
        <div className="space-y-5">
          
          {/* Header de convocatorias estilo editorial */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#1A1918]/10">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 bg-[#E6332A] border border-[#1A1918]/10 shadow-sm" />
              <h2 className="font-display font-semibold text-xl sm:text-2xl text-[#1A1918]  ">
                Convocatorias &amp; Calendario
              </h2>
            </div>

            <button
              onClick={() => setShowConvokeModal(true)}
              className="px-4 py-2 bg-[#F7B32B] hover:bg-[#e0a020] text-[#1A1918] border border-[#1A1918]/10 shadow-sm text-xs font-sans font-semibold rounded-xl flex items-center gap-1.5 transition active:shadow-none shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Convocar rodada</span>
            </button>
          </div>

          {/* Selector de Fechas Convocadas (Plaquitas mecánicas coleccionables) */}
          {tribuRodadas.length === 0 ? (
            <div className="bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl p-6 sm:p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E6332A]/10 text-[#E6332A] flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#1A1918]">
                Sin convocatorias próximas
              </h3>
              <p className="font-sans text-xs text-[#1A1918]/70 max-w-md mx-auto">
                Las convocatorias con fechas anteriores han concluido y están archivadas en la pestaña de Historial. ¡Convoca la próxima rodada para salir con el grupo!
              </p>
              <button
                onClick={() => setShowConvokeModal(true)}
                className="px-4 py-2 bg-[#F7B32B] hover:bg-[#e0a020] text-[#1A1918] border border-[#1A1918]/10 shadow-sm text-xs font-sans font-semibold rounded-xl inline-flex items-center gap-1.5 transition active:shadow-none"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Convocar rodada</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {tribuRodadas.map((rodada) => {
                const isSelected = activeRodada?.id === rodada.id;
                const rodadaProposals = routeProposals.filter(p => {
                  if (p.rodadaId !== rodada.id) return false;
                  if (p.isRecorded) return false;
                  if (tribuRecordedActivityIds.has(p.id)) return false;
                  if (p.title?.toLowerCase().startsWith('expedición grabada') || p.title?.toLowerCase().startsWith('ruta grabada')) return false;
                  return true;
                });
                const isConfirmed = singleConfirmedRodada?.id === rodada.id && rodada.status === 'fijada' && rodadaProposals.length > 0;

                return (
                  <button
                    key={rodada.id}
                    onClick={() => setSelectedRodadaId(rodada.id)}
                    className={`group relative text-left px-3.5 py-2.5 rounded-xl border transition-all duration-150 flex items-center gap-3 shrink-0 active:scale-[0.98] ${
                      isSelected
                        ? 'bg-[#1A1918] text-[#FAF6ED] border-[#1A1918] shadow-sm'
                        : 'bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border-[#1A1918]/15 shadow-sm'
                    }`}
                  >
                    {/* Badge de calendario con día y mes */}
                    <div className={`flex flex-col items-center justify-center px-2 py-1 rounded-lg border text-center min-w-[48px] shrink-0 ${
                      isSelected
                        ? 'bg-[#E6332A] text-white border-white/20'
                        : 'bg-[#F4EEDB] text-[#1A1918] border-[#1A1918]/10'
                    }`}>
                      <Calendar className="w-3 h-3 mb-0.5 opacity-80" />
                      <span className="text-[11px] font-mono font-bold leading-none">
                        {formatHumanDate(rodada.startDate, rodada.endDate, false)}
                      </span>
                    </div>

                    {/* Texto informativo de la rodada */}
                    <div className="min-w-0 pr-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-mono uppercase tracking-wider font-bold ${
                          isSelected ? 'text-[#F7B32B]' : 'text-[#E06423]'
                        }`}>
                          {isConfirmed ? 'Confirmada' : `${rodadaProposals.length} ${rodadaProposals.length === 1 ? 'propuesta' : 'propuestas'}`}
                        </span>
                      </div>
                      <p className={`text-xs font-sans font-semibold truncate max-w-[210px] sm:max-w-xs mt-0.5 ${
                        isSelected ? 'text-[#FAF6ED]' : 'text-[#1A1918]'
                      }`}>
                        {rodada.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Opciones para la Fecha Seleccionada */}
          {activeRodada && (
            <div className="space-y-4 pt-2">
              
              {/* Header de Propuestas estilo Cartel Serigráfico */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#1A1918]/10">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display font-semibold text-xl sm:text-2xl text-[#1A1918]  ">
                    Propuestas
                  </h3>
                  <span className="text-xs font-mono font-semibold text-[#1A1918] bg-[#F7B32B] border border-[#1A1918]/10 shadow-sm px-2.5 py-0.5 rounded-lg">
                    {activeProposals.length} {activeProposals.length === 1 ? 'OPCIÓN' : 'OPCIONES'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Botones de Administrar Convocatoria / Fecha (Editar y Borrar Rodada) */}
                  {(activeRodada.attendees?.[0]?.userId === currentUser.id || currentUser.handle === '@patricio' || isCreatorOrAdmin) && (
                    <div className="flex items-center gap-1.5 mr-1">
                      <button
                        type="button"
                        onClick={() => {
                          const newTitle = prompt('Editar título o convocatoria de la rodada:', activeRodada.title);
                          if (newTitle && newTitle.trim()) {
                            updateRodada(activeRodada.id, { title: newTitle.trim() });
                            setNotificationToast(`Convocatoria actualizada: "${newTitle.trim()}"`);
                            setTimeout(() => setNotificationToast(null), 3500);
                          }
                        }}
                        className="p-2 bg-[#FAF6ED] hover:bg-[#F7B32B] text-[#1A1918] border border-[#1A1918]/10 shadow-sm rounded-xl text-xs font-mono font-bold flex items-center gap-1 transition-all active:shadow-none"
                        title="Editar nombre de la convocatoria"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px] font-sans  ">Editar fecha</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`¿Eliminar la rodada "${activeRodada.title}" y todas sus propuestas asociadas?`)) {
                            deleteRodada(activeRodada.id);
                            setSelectedRodadaId(null);
                            setNotificationToast('Rodada y propuestas eliminadas.');
                            setTimeout(() => setNotificationToast(null), 3500);
                          }
                        }}
                        className="p-2 bg-[#FAF6ED] hover:bg-[#E6332A] hover:text-white text-stone-500 border border-[#1A1918]/10 shadow-sm rounded-xl text-xs font-mono font-bold flex items-center gap-1 transition-all active:shadow-none"
                        title="Borrar esta convocatoria"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => setShowInteractiveProposeModal(true)}
                    className="px-3.5 py-2 bg-[#E6332A] hover:bg-[#d02c24] text-white border border-[#1A1918]/10 shadow-sm text-xs font-sans font-semibold rounded-xl flex items-center gap-1.5 transition active:shadow-none shrink-0"
                    title="Proponer una nueva ruta para esta fecha"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>Proponer ruta</span>
                  </button>
                </div>
              </div>

              {/* Proposals Grid: Cartas Editoriales Risograph sobre Papel Cálido */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {sortedProposals.map((proposal, index) => {
                  const upvotesCount = proposal.votes?.length || 0;
                  const downvotesCount = proposal.downvotes?.length || 0;
                  const netScore = upvotesCount - downvotesCount;
                  const hasUpvoted = proposal.votes?.includes(currentUser.id);
                  const hasDownvoted = proposal.downvotes?.includes(currentUser.id);
                  const isLeader = index === 0 && netScore > 0;
                  const isWinner = activeRodada.winningRouteId === proposal.id;

                  return (
                    <div
                      key={proposal.id}
                      className={`bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl transition-all duration-200 flex flex-col justify-between overflow-hidden group ${
                        isWinner 
                          ? 'shadow-sm ring-2 ring-[#E6332A]'
                          : isLeader
                          ? 'shadow-sm hover:shadow-md'
                          : 'shadow-sm hover:shadow-md'
                      }`}
                    >
                      <div>
                        {/* Tactical Map Header with Topo Contours & GPS Vector Track */}
                        <div 
                          onClick={() => setDetailProposalId(proposal.id)}
                          className="cursor-pointer group/map overflow-hidden"
                        >
                          <RouteTacticalMapCard
                            proposal={proposal}
                            heightClass="h-44"
                            isWinner={isWinner}
                            isLeader={isLeader}
                            optionIndex={index}
                            showOverlayBadges={true}
                          />
                        </div>

                        {/* Card Body */}
                        <div className="p-4 space-y-3">
                          <div>
                            <h3 
                              onClick={() => setDetailProposalId(proposal.id)}
                              className="font-display font-semibold text-lg text-[#1A1918] group-hover:text-[#E6332A] transition-colors cursor-pointer leading-snug line-clamp-2 break-words"
                              title={proposal.title}
                            >
                              {proposal.title}
                            </h3>
                            <p className="text-xs text-[#1A1918]/80 line-clamp-2 mt-1 leading-relaxed font-sans font-medium">
                              {proposal.description}
                            </p>
                          </div>

                          {/* Proposer row */}
                          <div className="flex items-center justify-between text-xs text-[#1A1918]/80 border-y border-[#1A1918]/15 py-2 font-mono">
                            <div className="flex items-center gap-2 truncate">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={proposal.proposedByAvatar}
                                alt={proposal.proposedByName}
                                className="w-5 h-5 rounded-full object-cover border border-[#1A1918]/10 shrink-0 bg-[#F4EEDB]"
                              />
                              <span className="truncate font-bold text-[#1A1918]">Por {proposal.proposedByName}</span>
                            </div>
                            <span className="text-[#1A1918] shrink-0 font-bold bg-[#F4EEDB] px-2 py-0.5 border border-[#1A1918]/40 rounded text-[10px]">
                              {proposal.estimatedHours} est.
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Card Bottom: Collaborative Voting Toolbar */}
                      {/* Barra de Acciones y Votación Unificada */}
                      <div className="p-2.5 sm:p-3 bg-[#F4EEDB] border-t border-[#1A1918]/10 flex flex-col gap-2">
                        
                        {/* Fila principal: Votos a la izquierda, Acciones clave a la derecha */}
                        <div className="flex items-center justify-between gap-1.5">
                          {/* Bloque de votación compacto tipo pastilla */}
                          <div className="inline-flex items-center bg-[#FAF6ED] border border-[#1A1918]/15 rounded-xl p-0.5 shadow-sm">
                            {/* Upvote button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                voteRoute(proposal.id);
                              }}
                              className={`px-2 py-1 rounded-lg text-xs font-mono font-semibold flex items-center gap-1 transition-all ${
                                hasUpvoted
                                  ? 'bg-[#F7B32B] text-[#1A1918]'
                                  : 'text-[#1A1918] hover:bg-[#F4EEDB]'
                              }`}
                              title="Votar a favor"
                            >
                              <ThumbsUp className={`w-3.5 h-3.5 ${hasUpvoted ? 'fill-[#1A1918]' : ''}`} />
                              <span>{upvotesCount}</span>
                            </button>

                            <div className="w-[1px] h-3.5 bg-[#1A1918]/15 mx-0.5" />

                            {/* Downvote button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                downvoteRoute(proposal.id);
                              }}
                              className={`px-2 py-1 rounded-lg text-xs font-mono font-semibold flex items-center gap-1 transition-all ${
                                hasDownvoted
                                  ? 'bg-[#E6332A] text-white'
                                  : 'text-[#1A1918]/70 hover:bg-[#F4EEDB] hover:text-[#1A1918]'
                              }`}
                              title="Votar en contra"
                            >
                              <ThumbsDown className={`w-3.5 h-3.5 ${hasDownvoted ? 'fill-white' : ''}`} />
                              <span>{downvotesCount}</span>
                            </button>

                            {netScore !== 0 && (
                              <>
                                <div className="w-[1px] h-3.5 bg-[#1A1918]/15 mx-0.5" />
                                <span className={`px-1.5 py-0.5 text-[11px] font-mono font-bold ${
                                  netScore > 0 ? 'text-[#E06423]' : 'text-[#E6332A]'
                                }`}>
                                  {netScore > 0 ? `+${netScore}` : netScore}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Acciones principales: Comentarios, Compartir y Confirmar */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Comments Button */}
                            <button
                              onClick={() => setDetailProposalId(proposal.id)}
                              className="h-8 px-2.5 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/15 shadow-sm rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all"
                              title="Ver comentarios"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-[#1A1918]/70" />
                              <span>{proposal.comments?.length || 0}</span>
                            </button>

                            {/* Botón Compartir en WhatsApp */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSharingProposal(proposal);
                              }}
                              className="h-8 px-2.5 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] border border-[#25D366]/30 shadow-sm rounded-xl text-xs font-sans font-semibold flex items-center gap-1.5 transition-all"
                              title="Compartir ruta por WhatsApp"
                            >
                              <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                              <span className="hidden sm:inline text-xs">WhatsApp</span>
                            </button>

                            {/* Confirmar como Oficial / Rodada Ganadora */}
                            {isCreatorOrAdmin && (
                              isWinner ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    unlockWinningRoute(activeRodada.id);
                                  }}
                                  className="h-8 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white border border-[#1A1918]/10 shadow-sm rounded-xl text-[10px] font-sans font-bold uppercase tracking-wider flex items-center gap-1 transition-all"
                                  title="Rodada confirmada. Clic para reabrir votación"
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                  <span>Oficial</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleLockRoute(proposal.id);
                                  }}
                                  className="h-8 px-3 bg-[#E6332A] hover:bg-[#d02c24] text-white border border-[#1A1918]/10 shadow-sm rounded-xl text-[10px] font-sans font-bold uppercase tracking-wider flex items-center gap-1 transition-all"
                                  title="Confirmar esta opción como la rodada oficial"
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                  <span>Confirmar</span>
                                </button>
                              )
                            )}
                          </div>
                        </div>

                        {/* Fila secundaria: Herramientas de gestión limpias y compactas */}
                        {(isCreatorOrAdmin || proposal.proposedByUserId === currentUser.id || proposal.proposedByName?.toLowerCase().trim() === currentUser.name?.toLowerCase().trim() || currentUser.handle === '@patricio') && (
                          <div className="flex items-center justify-between pt-1.5 border-t border-[#1A1918]/10 text-[11px]">
                            <span className="text-[10px] font-sans text-[#1A1918]/50 italic">
                              Opciones de ruta
                            </span>

                            <div className="flex items-center gap-1">
                              {isCreatorOrAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (window.confirm(`¿Confirmas que ya rodaron "${proposal.title}"?\n\nSe moverá a la pestaña "Historial".`)) {
                                      archiveRouteProposal(proposal.id);
                                      setNotificationToast(`Ruta "${proposal.title}" archivada en el Historial.`);
                                      setTimeout(() => setNotificationToast(null), 3500);
                                    }
                                  }}
                                  className="px-2 py-0.5 bg-[#FAF6ED] hover:bg-emerald-50 text-stone-600 hover:text-emerald-700 border border-[#1A1918]/10 rounded-lg transition-all text-[10px] font-sans font-medium flex items-center gap-1"
                                  title="Marcar como ya rodada"
                                >
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>Ya rodada</span>
                                </button>
                              )}

                              {(proposal.proposedByUserId === currentUser.id || proposal.proposedByName?.toLowerCase().trim() === currentUser.name?.toLowerCase().trim() || currentUser.handle === '@patricio') && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingProposal(proposal);
                                    }}
                                    className="p-1 bg-[#FAF6ED] hover:bg-[#F7B32B] text-[#1A1918]/70 hover:text-[#1A1918] border border-[#1A1918]/10 rounded-lg transition-all"
                                    title="Editar propuesta"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (window.confirm(`¿Seguro que deseas eliminar la propuesta "${proposal.title}"?`)) {
                                        deleteRouteProposal(proposal.id);
                                      }
                                    }}
                                    className="p-1 bg-[#FAF6ED] hover:bg-[#E6332A] text-[#1A1918]/60 hover:text-white border border-[#1A1918]/10 rounded-lg transition-all"
                                    title="Eliminar propuesta"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Si solo hay 1 opción, invitar a proponer alternativas */}
              {activeProposals.length === 1 && (
                <div className="p-5 border border-[#1A1918]/10 bg-[#F4EEDB] rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="p-2.5 bg-[#FAF6ED] text-[#E6332A] border border-[#1A1918]/10 rounded-xl shadow-sm shrink-0">
                      <Plus className="w-5 h-5 stroke-[2.5]" />
                    </span>
                    <div>
                      <h4 className="font-sans font-semibold text-sm text-[#1A1918] ">¿Tienes otra ruta en mente para esta fecha?</h4>
                      <p className="text-[#1A1918]/80 text-xs mt-0.5 font-sans">
                        Propón un trazado alternativo para que la tribu debata y vote antes de rodar.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowInteractiveProposeModal(true)}
                    className="px-4 py-2.5 bg-[#F7B32B] hover:bg-[#e0a020] text-[#1A1918] border border-[#1A1918]/10 font-sans font-semibold text-xs rounded-xl shadow-sm shrink-0 transition active:shadow-none"
                  >
                    + Proponer Alternativa
                  </button>
                </div>
              )}

              {activeProposals.length === 0 && (
                <div className="p-10 border border-[#1A1918]/10 bg-[#FAF6ED] rounded-2xl shadow-sm text-center space-y-4">
                  <Compass className="w-10 h-10 text-[#E6332A] mx-auto animate-spin-slow" />
                  <p className="text-sm font-sans font-bold text-[#1A1918]">Aún no hay opciones de ruta propuestas para esta fecha.</p>
                  <button
                    onClick={() => setShowInteractiveProposeModal(true)}
                    className="px-5 py-2.5 bg-[#E6332A] text-white border border-[#1A1918]/10 font-sans font-semibold text-xs rounded-xl shadow-sm"
                  >
                    Proponer la primera opción
                  </button>
                </div>
              )}
              </div>
            )}
        </div>
      )}
      {/* =================================================================== */}
      {/* 4. TAB: HISTORIAL DE RUTAS DEL GRUPO (BITÁCORA Y ARCHIVO GPX)       */}
      {/* =================================================================== */}
      {activeTribuTab === 'historial' && (
        <div className="space-y-6">
          {/* Header de la bitácora */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#1A1918]/10 gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 bg-[#1A1918] border border-[#1A1918]/10 shadow-sm" />
              <div>
                <h2 className="font-display font-semibold text-xl sm:text-2xl text-[#1A1918]">
                  Historial de Rutas Rodadas ({completeHistoryRoutes.length})
                </h2>
                <p className="text-xs text-[#1A1918]/70 font-sans mt-0.5">
                  Rutas y expediciones completadas y recorridas por {activeTribu.name}.
                </p>
              </div>
            </div>

            {onOpenRecordRoute && (
              <button
                type="button"
                onClick={onOpenRecordRoute}
                className="px-4 py-2 bg-[#E6332A] hover:bg-[#d02c24] text-white border border-[#1A1918]/10 shadow-sm text-xs font-sans font-semibold rounded-xl flex items-center justify-center gap-1.5 transition active:shadow-none shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current text-[#F7B32B]" />
                <span>+ Grabar Nueva Ruta</span>
              </button>
            )}
          </div>

          {/* Grid de rutas grabadas y rodadas en el historial */}
          {completeHistoryRoutes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {completeHistoryRoutes.map((route) => {
                const gmapsUrl = buildOrderedGoogleMapsUrl(route);
                const proposer = users.find(u => u.id === route.proposedByUserId);
                const linkedRodada = route.rodadaId ? allTribuRodadas.find(r => r.id === route.rodadaId) : null;
                const isCompletedExpedition = linkedRodada && (isPastRodada(linkedRodada) || linkedRodada.status === 'completada');

                return (
                  <div
                    key={route.id}
                    onClick={() => setDetailProposalId(route.id)}
                    className="bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden group cursor-pointer"
                  >
                    <div>
                      {/* Map preview */}
                      <div className="h-44 w-full relative bg-[#1A1918] overflow-hidden border-b border-[#1A1918]/10">
                        <RouteTacticalMapCard
                          proposal={route}
                          className="w-full h-full pointer-events-none group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                          <span className="px-2 py-0.5 bg-[#FAF6ED] border border-[#1A1918]/10 text-[#1A1918] text-[9px] font-mono font-semibold uppercase rounded shadow-sm">
                            {route.difficulty || 'Intermedia'}
                          </span>
                          {isCompletedExpedition && (
                            <span className="px-2 py-0.5 bg-emerald-600 text-white text-[9px] font-mono font-semibold uppercase rounded shadow-sm">
                              ✓ Rodada
                            </span>
                          )}
                        </div>
                        <div className="absolute top-2.5 right-2.5 z-10">
                          <span className="px-2.5 py-0.5 bg-[#1A1918] text-[#FAF6ED] border border-[#1A1918]/10 text-[10px] font-mono font-semibold rounded shadow-sm">
                            {route.totalKm} KM
                          </span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-3">
                        <div>
                          <div className="flex items-center justify-between gap-1.5 text-xs text-[#E6332A] font-bold font-mono">
                            <div className="flex items-center gap-1.5 truncate">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{route.destination || 'Ruta del Club'}</span>
                            </div>
                            {linkedRodada?.startDate && (
                              <span className="text-[10px] text-[#1A1918]/60 font-mono shrink-0">
                                {formatHumanDate(linkedRodada.startDate, linkedRodada.endDate, true)}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display font-semibold text-base text-[#1A1918] group-hover:text-[#E6332A] transition-colors leading-snug line-clamp-1 mt-1">
                            {route.title}
                          </h3>
                          {route.description && (
                            <p className="text-xs text-[#1A1918]/70 line-clamp-2 mt-1 font-sans">
                              {route.description}
                            </p>
                          )}
                        </div>

                        {/* Telemetry info: Asfalto vs Terracería */}
                        <div className="grid grid-cols-2 gap-2 p-2 bg-[#F4EEDB] border border-[#1A1918]/20 rounded-xl text-xs font-mono">
                          <div className="flex items-center gap-1.5">
                            <Bike className="w-3.5 h-3.5 text-[#1A1918]/70" />
                            <span className="text-[#1A1918] font-bold">{route.asphaltPercentage || (100 - route.offroadPercentage)}% Asfalto</span>
                          </div>
                          <div className="flex items-center gap-1.5 justify-end">
                            <Mountain className="w-3.5 h-3.5 text-[#E06423]" />
                            <span className="text-[#1A1918] font-bold">{route.offroadPercentage}% Terracería</span>
                          </div>
                        </div>

                        {/* Author info */}
                        <div className="flex items-center justify-between text-xs text-[#1A1918]/80 border-t border-[#1A1918]/15 pt-2.5 font-mono">
                          <div className="flex items-center gap-2 truncate">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={route.proposedByAvatar || proposer?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'}
                              alt={route.proposedByName}
                              className="w-5 h-5 rounded-full object-cover border border-[#1A1918]/10 shrink-0"
                            />
                            <span className="truncate font-bold text-[#1A1918]">Por {route.proposedByName}</span>
                          </div>
                          <span className="text-[10px] text-[#1A1918]/70 font-mono">
                            {linkedRodada ? `${linkedRodada.attendees?.length || 1} Pilotos` : `${route.waypoints?.length || 0} waypoints`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions: Google Maps & Ver Detalle */}
                    <div className="p-3 bg-[#F4EEDB] border-t border-[#1A1918]/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailProposalId(route.id);
                        }}
                        className="px-3 py-1.5 bg-[#FAF6ED] hover:bg-white text-[#1A1918] border border-[#1A1918]/10 rounded-xl text-xs font-sans font-semibold transition-all shadow-sm active:shadow-none cursor-pointer"
                      >
                        Ver detalle
                      </button>

                      <div className="flex items-center gap-1.5">
                        <a
                          href={gmapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="px-3 py-1.5 bg-[#1A1918] hover:bg-black text-white border border-[#1A1918]/10 rounded-xl text-xs font-sans font-semibold flex items-center gap-1.5 transition-all shadow-sm active:shadow-none"
                          title="Abrir recorrido completo en Google Maps"
                        >
                          <ExternalLink className="w-3 h-3 text-[#F7B32B]" />
                          <span>Google Maps</span>
                        </a>

                        {/* Botones Editar y Borrar Ruta (Solo quien la publicó o Patricio) */}
                        {(route.proposedByUserId === currentUser.id || route.proposedByName?.toLowerCase().trim() === currentUser.name?.toLowerCase().trim() || currentUser.handle === '@patricio') && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingProposal(route);
                              }}
                              className="p-1.5 bg-[#FAF6ED] hover:bg-[#F7B32B] text-[#1A1918]/70 hover:text-[#1A1918] border border-[#1A1918]/10 rounded-xl transition-all shadow-sm active:shadow-none cursor-pointer"
                              title="Editar tu ruta"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(`¿Seguro que deseas eliminar la ruta grabada "${route.title}"? Esta acción no se puede deshacer.`)) {
                                  deleteRouteProposal(route.id);
                                }
                              }}
                              className="p-1.5 bg-[#FAF6ED] hover:bg-[#E6332A] text-[#1A1918]/60 hover:text-white border border-[#1A1918]/10 rounded-xl transition-all shadow-sm active:shadow-none cursor-pointer"
                              title="Eliminar tu ruta del historial"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 border border-[#1A1918]/10 bg-[#FAF6ED] rounded-[24px] shadow-sm text-center space-y-4 max-w-lg mx-auto">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F4EEDB] border border-[#1A1918]/10 flex items-center justify-center shadow-sm">
                <Map className="w-7 h-7 text-[#E6332A]" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display font-semibold text-lg text-[#1A1918]">
                  Sin rutas rodadas aún
                </h3>
                <p className="text-xs text-[#1A1918]/70 font-sans leading-relaxed">
                  Aquí solo se archivarán las rutas que efectivamente ya se hayan rodado y completado seleccionando a {activeTribu.name}.
                </p>
              </div>
              {onOpenRecordRoute && (
                <button
                  type="button"
                  onClick={onOpenRecordRoute}
                  className="px-5 py-2.5 bg-[#E6332A] hover:bg-[#d02c24] text-white border border-[#1A1918]/10 font-sans font-semibold text-xs rounded-xl shadow-sm inline-flex items-center gap-2 transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-[#F7B32B]" />
                  <span>Grabar la primera ruta</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* 4. MODAL: DETALLE DE RUTA + VOTACIÓN + COMENTARIOS (RISOGRAPH)      */}
      {/* =================================================================== */}
      {selectedProposalForDetail && (
        <div className="fixed inset-0 z-[70] bg-[#1A1918]/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="border border-[#1A1918]/10 bg-[#FAF6ED] rounded-[28px] max-w-2xl w-full p-4 sm:p-6 space-y-4 sm:space-y-5 my-auto max-h-[90vh] overflow-y-auto overscroll-contain font-sans text-[#1A1918] shadow-sm pb-[max(2.5rem,env(safe-area-inset-bottom))]">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-[#1A1918]/10 pb-4 gap-3">
              <div>
                <span className="text-[10px] font-mono text-[#E6332A] uppercase font-semibold tracking-widest block mb-1">
                  {activeTribuTab === 'historial' ? 'RUTA RODADA • HISTORIAL' : 'DETALLE DE RUTA • PROPUESTA'}
                </span>
                <h3 className="font-display font-semibold text-2xl sm:text-3xl text-[#1A1918] leading-tight">
                  {selectedProposalForDetail.title}
                </h3>
                <p className="text-xs font-mono font-bold text-[#1A1918]/70 mt-1">
                  {activeTribuTab === 'historial' ? `Rodada y archivada por ${selectedProposalForDetail.proposedByName}` : `Propuesta por ${selectedProposalForDetail.proposedByName}`} para {selectedProposalForDetail.destination}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Botón rápido de Compartir en el header */}
                <button
                  type="button"
                  onClick={() => setSharingProposal(selectedProposalForDetail)}
                  className="px-2.5 py-1.5 bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/30 rounded-xl shadow-sm active:shadow-none transition flex items-center gap-1.5"
                  title="Compartir ruta protegida por WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                  <span className="hidden sm:inline text-xs font-sans font-semibold">Compartir</span>
                </button>

                {(selectedProposalForDetail.proposedByUserId === currentUser.id || selectedProposalForDetail.proposedByName?.toLowerCase().trim() === currentUser.name?.toLowerCase().trim() || currentUser.handle === '@patricio') && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProposal(selectedProposalForDetail);
                        setDetailProposalId(null);
                      }}
                      className="p-2 bg-[#FAF6ED] hover:bg-[#F7B32B] text-[#1A1918]/80 hover:text-[#1A1918] border border-[#1A1918]/10 rounded-xl shadow-sm active:shadow-none transition"
                      title="Editar tu propuesta"
                    >
                      <Pencil className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`¿Seguro que deseas eliminar la ruta grabada "${selectedProposalForDetail.title}"? Esta acción no se puede deshacer.`)) {
                          deleteRouteProposal(selectedProposalForDetail.id);
                          setDetailProposalId(null);
                        }
                      }}
                      className="p-2 bg-[#FAF6ED] hover:bg-[#E6332A] text-[#1A1918]/70 hover:text-white border border-[#1A1918]/10 rounded-xl shadow-sm active:shadow-none transition"
                      title="Eliminar tu ruta"
                    >
                      <Trash2 className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => setDetailProposalId(null)}
                  className="p-2 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/10 rounded-xl shadow-sm active:shadow-none transition"
                  title="Cerrar modal"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            {/* Tactical Topo Map & Quick Metrics in Detail Modal */}
            <div className="border border-[#1A1918]/10 rounded-2xl overflow-hidden shadow-sm">
              <RouteTacticalMapCard
                proposal={selectedProposalForDetail}
                heightClass="h-52"
                showOverlayBadges={true}
              />
            </div>

            {/* Voting Bar in Detail Modal (Solo para propuestas en votación de rodadas) */}
            {activeTribuTab !== 'historial' && activeRodada && activeRodada.status !== 'completada' && (
              <div className="bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl p-3 sm:p-4 shadow-sm space-y-3">
                {/* Row 1: Community Vote */}
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <span className={`text-sm font-mono font-semibold px-2.5 py-1 rounded-xl border border-[#1A1918]/10 bg-[#F4EEDB] shadow-sm ${
                      ((selectedProposalForDetail.votes?.length || 0) - (selectedProposalForDetail.downvotes?.length || 0)) > 0
                        ? 'text-[#E06423]'
                        : ((selectedProposalForDetail.votes?.length || 0) - (selectedProposalForDetail.downvotes?.length || 0)) < 0
                        ? 'text-[#E6332A]'
                        : 'text-[#1A1918]'
                    }`}>
                      {((selectedProposalForDetail.votes?.length || 0) - (selectedProposalForDetail.downvotes?.length || 0)) > 0 
                        ? `+${(selectedProposalForDetail.votes?.length || 0) - (selectedProposalForDetail.downvotes?.length || 0)}`
                        : (selectedProposalForDetail.votes?.length || 0) - (selectedProposalForDetail.downvotes?.length || 0)}
                    </span>

                    <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#1A1918]/70">
                      <span className="flex items-center gap-1" title="Votos a favor">
                        <ThumbsUp className="w-3.5 h-3.5 text-emerald-700" />
                        <span>{selectedProposalForDetail.votes?.length || 0}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1" title="Votos en contra">
                        <ThumbsDown className="w-3.5 h-3.5 text-[#E6332A]" />
                        <span>{selectedProposalForDetail.downvotes?.length || 0}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => voteRoute(selectedProposalForDetail.id)}
                      title="Votar a favor"
                      className={`px-3.5 py-2 border border-[#1A1918]/10 rounded-xl text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer active:shadow-none min-h-[40px] ${
                        selectedProposalForDetail.votes?.includes(currentUser.id)
                          ? 'bg-[#F7B32B] text-[#1A1918] shadow-none '
                          : 'bg-[#F4EEDB] text-[#1A1918] shadow-sm hover:bg-[#F7B32B]'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>Votar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downvoteRoute(selectedProposalForDetail.id)}
                      title="Votar en contra"
                      className={`p-2 border border-[#1A1918]/10 rounded-xl text-xs font-mono font-semibold flex items-center justify-center transition cursor-pointer active:shadow-none min-w-[40px] min-h-[40px] ${
                        selectedProposalForDetail.downvotes?.includes(currentUser.id)
                          ? 'bg-[#E6332A] text-white shadow-none '
                          : 'bg-[#F4EEDB] text-[#1A1918] shadow-sm hover:bg-[#E6332A] hover:text-white'
                      }`}
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Tactical Actions & Route Decision */}
                <div className="pt-3 border-t border-[#1A1918]/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  {/* Botón de Selección Oficial / Ganadora */}
                  {activeRodada?.winningRouteId === selectedProposalForDetail.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        unlockWinningRoute(activeRodada.id);
                      }}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-sans font-semibold border border-[#1A1918]/10 shadow-sm rounded-xl transition flex items-center justify-center gap-1.5 active:shadow-none min-h-[42px]"
                      title="Esta ruta ya es la oficial. Clic para reabrir votaciones"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>✓ Ruta Oficial Elegida</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeRodada) {
                          handleLockRoute(selectedProposalForDetail.id);
                          setDetailProposalId(null);
                        }
                      }}
                      className="px-4 py-2.5 bg-[#E6332A] hover:bg-[#d02c24] text-white text-xs font-sans font-semibold border border-[#1A1918]/10 shadow-sm rounded-xl transition flex items-center justify-center gap-1.5 active:shadow-none min-h-[42px]"
                      title="Seleccionar esta propuesta como la ruta ganadora de la rodada"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Elegir como Ruta Ganadora</span>
                    </button>
                  )}

                  {/* Acciones Secundarias Limpias: Compartir, Maps, Grabar y Ya la rodamos */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Botón Compartir en WhatsApp */}
                    <button
                      type="button"
                      onClick={() => setSharingProposal(selectedProposalForDetail)}
                      className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] text-xs font-sans font-semibold border border-[#25D366]/30 shadow-sm rounded-xl transition flex items-center justify-center gap-2 active:shadow-none whitespace-nowrap min-h-[42px]"
                      title="Compartir ruta protegida por WhatsApp"
                    >
                      <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                      <span>WhatsApp</span>
                    </button>

                    <a
                      href={buildOrderedGoogleMapsUrl(selectedProposalForDetail)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-[#F4EEDB] hover:bg-[#1A1918] hover:text-white text-[#1A1918] text-xs font-mono font-bold border border-[#1A1918]/10 shadow-sm rounded-xl transition flex items-center justify-center gap-1.5 active:shadow-none whitespace-nowrap min-h-[42px]"
                      title="Abrir este trazado en Google Maps"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Maps ↗</span>
                    </a>

                    {onOpenRecordRoute && (
                      <button
                        type="button"
                        onClick={() => {
                          setDetailProposalId(null);
                          onOpenRecordRoute();
                        }}
                        className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-[#F4EEDB] hover:bg-[#F7B32B] text-[#1A1918] text-xs font-mono font-bold border border-[#1A1918]/10 shadow-sm rounded-xl transition flex items-center justify-center gap-1.5 active:shadow-none whitespace-nowrap min-h-[42px]"
                        title="Iniciar grabación GPS de la rodada"
                      >
                        <Play className="w-3.5 h-3.5 fill-current text-[#E6332A]" />
                        <span>Grabar</span>
                      </button>
                    )}

                    {/* Marcar como ya rodada */}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`¿Ya rodaron esta ruta ("${selectedProposalForDetail.title}")? Se archivará en el Historial de la Tribu.`)) {
                          archiveRouteProposal(selectedProposalForDetail.id);
                          setDetailProposalId(null);
                        }
                      }}
                      className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono font-bold border border-[#1A1918]/10 shadow-sm rounded-xl transition flex items-center justify-center gap-1.5 active:shadow-none whitespace-nowrap min-h-[42px]"
                      title="Marcar como ya rodada y pasar al Historial"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Ya la rodamos</span>
                    </button>

                    {/* Editar o Borrar para el creador */}
                    {(selectedProposalForDetail.proposedByUserId === currentUser.id || selectedProposalForDetail.proposedByName?.toLowerCase().trim() === currentUser.name?.toLowerCase().trim() || currentUser.handle === '@patricio') && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const p = selectedProposalForDetail;
                            setDetailProposalId(null);
                            setEditingProposal(p);
                          }}
                          className="p-2.5 bg-[#F4EEDB] hover:bg-[#F7B32B] text-[#1A1918] border border-[#1A1918]/10 shadow-sm rounded-xl transition active:shadow-none min-h-[42px]"
                          title="Editar propuesta"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`¿Seguro que deseas eliminar la propuesta "${selectedProposalForDetail.title}"?`)) {
                              deleteRouteProposal(selectedProposalForDetail.id);
                              setDetailProposalId(null);
                            }
                          }}
                          className="p-2.5 bg-[#F4EEDB] hover:bg-[#E6332A] hover:text-white text-[#1A1918]/70 border border-[#1A1918]/10 shadow-sm rounded-xl transition active:shadow-none min-h-[42px]"
                          title="Eliminar propuesta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Acciones para ruta ya grabada en el historial */}
            {activeTribuTab === 'historial' && (
              <div className="p-3 bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl shadow-sm flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold text-[#1A1918]/80 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Ruta archivada en el historial de {activeTribu.name}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSharingProposal(selectedProposalForDetail)}
                    className="px-3.5 py-1.5 bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] text-xs font-sans font-semibold border border-[#25D366]/30 shadow-sm rounded-xl transition flex items-center gap-1.5 active:shadow-none"
                    title="Compartir ruta del historial por WhatsApp"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`¿Reactivar "${selectedProposalForDetail.title}" como propuesta activa?`)) {
                        unarchiveRouteProposal(selectedProposalForDetail.id);
                        setDetailProposalId(null);
                      }
                    }}
                    className="px-3 py-1.5 bg-[#F4EEDB] hover:bg-[#F7B32B] text-[#1A1918] text-xs font-mono font-bold border border-[#1A1918]/10 shadow-sm rounded-xl transition flex items-center gap-1.5 active:shadow-none"
                    title="Volver a mover a propuestas activas"
                  >
                    <span>↺ Mover a Propuestas</span>
                  </button>
                  <a
                    href={buildOrderedGoogleMapsUrl(selectedProposalForDetail)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 bg-[#1A1918] hover:bg-black text-white text-xs font-sans font-semibold border border-[#1A1918]/10 shadow-sm rounded-xl transition flex items-center gap-1.5 active:shadow-none shrink-0"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#F7B32B]" />
                    <span>Google Maps ↗</span>
                  </a>
                </div>
              </div>
            )}

            {/* Description & Technical Itinerary */}
            <div className="space-y-2 text-xs">
              <span className="text-[11px] font-mono text-[#1A1918] uppercase tracking-wider block font-semibold">
                Descripción &amp; Plan de Ruta
              </span>
              <p className="text-[#1A1918] leading-relaxed bg-[#FAF6ED] border border-[#1A1918]/10 rounded-2xl p-4 font-sans font-medium shadow-sm">
                {selectedProposalForDetail.description}
              </p>
              {selectedProposalForDetail.itinerary && selectedProposalForDetail.itinerary[0] && (
                <div className="text-xs text-[#1A1918] bg-[#F4EEDB] border border-[#1A1918]/10 rounded-2xl p-4 space-y-1.5 shadow-sm font-sans">
                  <p><strong className="font-sans font-semibold text-[#1A1918]">Terreno:</strong> {selectedProposalForDetail.itinerary[0].terrainType}</p>
                  <p><strong className="font-sans font-semibold text-[#1A1918]">Itinerario:</strong> {selectedProposalForDetail.itinerary[0].description}</p>
                </div>
              )}
            </div>

            {/* Collaborative Comments Section */}
            <div className="border-t border-[#1A1918]/10 pt-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-xs font-mono text-[#1A1918] font-semibold">
                  Comentarios del Grupo ({selectedProposalForDetail.comments?.length || 0})
                </span>
                <span className="text-[10px] sm:text-[11px] font-mono text-[#1A1918]/60 font-bold">
                  Notas breves sobre esta opción
                </span>
              </div>

              {/* Comments List */}
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {selectedProposalForDetail.comments && selectedProposalForDetail.comments.length > 0 ? (
                  selectedProposalForDetail.comments.map(c => (
                    <div key={c.id} className="p-3 bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl text-xs space-y-1 shadow-sm">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="font-semibold text-[#1A1918]">{c.userName}</span>
                        <span className="text-[#1A1918]/60 font-bold">{c.createdAt}</span>
                      </div>
                      <p className="text-[#1A1918]/90 font-sans leading-normal font-medium">{c.text}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#1A1918]/60 font-sans py-2">
                    Aún no hay comentarios sobre esta ruta. Sé el primero en dejar una sugerencia o nota.
                  </p>
                )}
              </div>

              {/* Add Comment Input */}
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSendComment();
                    }
                  }}
                  placeholder="Añade un comentario sobre esta opción..."
                  className="flex-1 bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-xs text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                />
                <button
                  type="button"
                  onClick={handleSendComment}
                  disabled={!commentInput.trim()}
                  className="px-4 py-2.5 bg-[#E6332A] hover:bg-[#d02c24] disabled:opacity-40 text-white text-xs font-bold transition border border-[#1A1918]/10 rounded-xl shadow-sm active:shadow-none shrink-0"
                >
                  <Send className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-[#1A1918]/10 pt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailProposalId(null)}
                className="px-5 py-2 bg-[#FAF6ED] hover:bg-[#F4EEDB] border border-[#1A1918]/10 rounded-xl text-[#1A1918] text-xs font-sans font-semibold shadow-sm active:shadow-none transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 5. MODAL: PROPUESTA RÁPIDA DE RUTA ALTERNATIVA                    */}
      {/* =================================================================== */}
      {showProposeModal && (
        <div className="fixed inset-0 z-[70] bg-[#1A1918]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="border border-[#1A1918]/10 bg-[#FAF6ED] rounded-[28px] max-w-lg w-full p-5 sm:p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto font-sans text-[#1A1918] shadow-sm">
            
            <div className="flex items-center justify-between border-b border-[#1A1918]/10 pb-3">
              <div>
                <span className="font-mono text-[10px] text-[#E6332A] uppercase tracking-widest font-semibold flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  PROPONER RUTA ALTERNATIVA
                </span>
                <h3 className="font-display font-semibold text-xl text-[#1A1918] mt-0.5">
                  Alternativa para el {formatHumanDate(activeRodada.startDate, activeRodada.endDate, true)}
                </h3>
                <p className="text-xs font-sans text-[#1A1918]/70 mt-0.5 font-medium">
                  Al enviar tu propuesta, se notificará a los celulares de los pilotos de la tribu para que voten entre las opciones.
                </p>
              </div>
              <button 
                onClick={() => setShowProposeModal(false)} 
                className="p-1.5 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/10 rounded-xl shadow-sm active:shadow-none transition shrink-0"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            <form onSubmit={handleQuickProposeSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">Título de la ruta</label>
                <input
                  type="text"
                  required
                  value={propTitle}
                  onChange={(e) => setPropTitle(e.target.value)}
                  placeholder="Ej. Brecha de los Volcanes & Paso de Cortés"
                  className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">Destino principal</label>
                  <input
                    type="text"
                    required
                    value={propDestination}
                    onChange={(e) => setPropDestination(e.target.value)}
                    placeholder="Ej. Paso de Cortés"
                    className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                  />
                </div>
                <div>
                  <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">Estado</label>
                  <input
                    type="text"
                    value={propState}
                    onChange={(e) => setPropState(e.target.value)}
                    className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">Distancia Total (km)</label>
                  <input
                    type="number"
                    value={propKm}
                    onChange={(e) => setPropKm(e.target.value)}
                    className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                  />
                </div>
                <div>
                  <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">% Terracería (Off-Road)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={propOffroad}
                    onChange={(e) => setPropOffroad(e.target.value)}
                    className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">Hora de salida</label>
                  <input
                    type="text"
                    value={propMeetingTime}
                    onChange={(e) => setPropMeetingTime(e.target.value)}
                    className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                  />
                </div>
                <div>
                  <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">Punto de encuentro</label>
                  <input
                    type="text"
                    value={propMeetingPoint}
                    onChange={(e) => setPropMeetingPoint(e.target.value)}
                    className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl px-3.5 py-2.5 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-[#1A1918] uppercase text-[10px] font-mono font-semibold block mb-1">Plan / Resumen de la Ruta</label>
                <textarea
                  rows={2}
                  value={propPlan}
                  onChange={(e) => setPropPlan(e.target.value)}
                  placeholder="Por qué propones esta ruta, tipo de motos y parada a comer..."
                  className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl p-3 text-[#1A1918] placeholder-[#1A1918]/50 focus:outline-none focus:border-[#E6332A] font-sans font-medium resize-none"
                />
              </div>

              <div className="pt-3 border-t border-[#1A1918]/10 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowProposeModal(false)}
                  className="w-1/2 py-2.5 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/10 rounded-xl font-sans font-semibold text-xs shadow-sm active:shadow-none transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-[#E6332A] hover:bg-[#d02c24] text-white border border-[#1A1918]/10 rounded-xl font-sans font-semibold text-xs shadow-sm active:shadow-none transition"
                >
                  Proponer a la tribu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 6. MODAL: TARJETITA DEL PLAN DE LA RODADA (EXPEDICIÓN DETALLADA)    */}
      {/* =================================================================== */}
      {showPlanCardModal && (selectedConfirmedRodadaForPlan || activeRodada) && (
        <PlanCardModal
          rodada={selectedConfirmedRodadaForPlan || activeRodada!}
          winningRoute={
            (() => {
              const r = selectedConfirmedRodadaForPlan || activeRodada!;
              return r.winningRouteId 
                ? routeProposals.find(p => p.id === r.winningRouteId) || routeProposals.find(p => p.rodadaId === r.id) || undefined
                : routeProposals.find(p => p.rodadaId === r.id) || undefined;
            })()
          }
          currentUser={currentUser}
          allUsers={users}
          userBikes={userBikes}
          onClose={() => {
            setShowPlanCardModal(false);
            setSelectedConfirmedRodadaForPlan(null);
          }}
          onRsvp={rsvpRodada}
          formatHumanDate={formatHumanDate}
          onOpenRecordRoute={onOpenRecordRoute}
        />
      )}

      {/* =================================================================== */}
      {/* 7. MODAL: PROPOSITOR MINIMALISTA POR PASOS (KISS ALTERNATIVA)       */}
      {/* =================================================================== */}
      {showInteractiveProposeModal && (
        <StepByStepRodadaModal
          isOpen={showInteractiveProposeModal}
          mode="alternative"
          activeRodada={activeRodada}
          currentUser={currentUser}
          onClose={() => setShowInteractiveProposeModal(false)}
          onSubmitAlternative={handleInteractiveProposalSubmit}
          formatHumanDate={formatHumanDate}
        />
      )}

      {/* =================================================================== */}
      {/* 8. MODAL: CONVOCAR FECHA / NUEVA RODADA POR PASOS (KISS CONVOCAR)   */}
      {/* =================================================================== */}
      {showConvokeModal && (
        <StepByStepRodadaModal
          isOpen={showConvokeModal}
          mode="convoke"
          activeRodada={activeRodada}
          currentUser={currentUser}
          onClose={() => setShowConvokeModal(false)}
          onSubmitConvoke={handleConvokeSubmit}
          formatHumanDate={formatHumanDate}
        />
      )}

      {/* =================================================================== */}
      {/* 8.1 MODAL: EDITAR RUTA / PROPUESTA                                  */}
      {/* =================================================================== */}
      {editingProposal && (
        <StepByStepRodadaModal
          isOpen={Boolean(editingProposal)}
          mode="edit"
          initialProposal={editingProposal}
          activeRodada={activeRodada}
          currentUser={currentUser}
          onClose={() => setEditingProposal(null)}
          onUpdateProposal={(id, updates) => {
            updateRouteProposal(id, updates);
            setEditingProposal(null);
            setNotificationToast(`Ruta "${updates.title || editingProposal.title}" actualizada con éxito.`);
            setTimeout(() => setNotificationToast(null), 4000);
          }}
          formatHumanDate={formatHumanDate}
        />
      )}

      {/* =================================================================== */}
      {/* 9. MODAL: AÑADIR O INVITAR PILOTOS A LA TRIBU                       */}
      {/* =================================================================== */}
      {showAddPilotModal && activeTribu && (
        <div className="fixed inset-0 z-[70] bg-[#1A1918]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="border border-[#1A1918]/10 bg-[#FAF6ED] rounded-[28px] max-w-lg w-full p-5 sm:p-6 space-y-5 my-auto max-h-[92vh] overflow-y-auto font-sans text-[#1A1918] shadow-sm">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#1A1918]/10 pb-4 gap-3">
              <div>
                <span className="text-[10px] font-mono text-[#E6332A] uppercase font-semibold tracking-widest block mb-1">
                  AÑADIR O INVITAR PILOTOS
                </span>
                <h3 className="font-display font-semibold text-xl text-[#1A1918]  ">
                  Añadir Piloto a {activeTribu.name}
                </h3>
                <p className="text-xs font-sans text-[#1A1918]/70 mt-0.5 font-medium">
                  Los nuevos pilotos se reflejarán de inmediato en los posts y rodadas de la tribu.
                </p>
              </div>
              <button
                onClick={() => setShowAddPilotModal(false)}
                className="p-1.5 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/10 rounded-xl shadow-sm active:shadow-none transition shrink-0"
                title="Cerrar"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Invite code quick copy */}
            <div className="p-3.5 bg-[#F4EEDB] border border-[#1A1918]/10 rounded-xl flex items-center justify-between gap-3 shadow-sm">
              <div>
                <span className="text-[10px] font-mono text-[#1A1918]/70 uppercase block font-semibold">Clave de Invitación de la Tribu</span>
                <span className="text-sm font-semibold text-[#1A1918] tracking-wider font-mono">{activeTribu.inviteCode}</span>
              </div>
              <button
                onClick={() => handleCopyCode(activeTribu.inviteCode)}
                className="px-3 py-1.5 bg-[#F7B32B] hover:bg-[#e0a020] text-[#1A1918] border border-[#1A1918]/10 rounded-lg shadow-sm active:shadow-none text-xs font-mono font-semibold transition flex items-center gap-1.5 shrink-0"
              >
                <Key className="w-3.5 h-3.5 text-[#1A1918]" />
                <span>Copiar clave</span>
              </button>
            </div>

            {/* Available community riders */}
            <div className="space-y-3">
              <span className="text-[11px] font-mono text-[#1A1918] uppercase font-semibold tracking-wider block">
                Pilotos disponibles en NAO ({users.filter(u => !activeTribu.members.some(m => m.userId === u.id)).length})
              </span>

              {(() => {
                const available = users.filter(u => !activeTribu.members.some(m => m.userId === u.id));
                if (available.length === 0) {
                  return (
                    <div className="p-4 text-center border border-dashed border-[#1A1918]/30 rounded-xl text-xs text-[#1A1918]/70 font-sans font-medium">
                      Todos los pilotos registrados ya forman parte de esta tribu.
                    </div>
                  );
                }

                return (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {available.map(u => {
                      const bike = motorcycles?.find(m => m.userId === u.id);
                      return (
                        <div 
                          key={u.id}
                          className="p-3 bg-[#FAF6ED] border border-[#1A1918]/10 rounded-xl flex items-center justify-between gap-3 shadow-sm hover:bg-[#F4EEDB] transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img 
                              src={u.avatar} 
                              alt={u.name} 
                              className="w-9 h-9 rounded-full object-cover border border-[#1A1918]/10 shrink-0" 
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-sans font-semibold text-[#1A1918] truncate">{u.name}</p>
                              <p className="text-[10px] font-mono text-[#1A1918]/70 truncate font-bold">
                                {bike ? `${bike.brand} ${bike.model}` : u.handle}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              addCrewMember(activeTribu.id, u.id, 'Rider');
                              setNotificationToast(`${u.name} ha sido añadido a ${activeTribu.name}.`);
                              try {
                                confetti({ particleCount: 25, spread: 60 });
                              } catch {}
                            }}
                            className="px-3 py-1.5 bg-[#E6332A] hover:bg-[#d02c24] text-white border border-[#1A1918]/10 rounded-lg shadow-sm active:shadow-none text-[11px] font-sans font-semibold transition flex items-center gap-1 shrink-0"
                          >
                            <UserPlus className="w-3 h-3 stroke-[2.5]" />
                            <span>+ Añadir</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="border-t border-[#1A1918]/10 pt-4 flex justify-end">
              <button
                onClick={() => setShowAddPilotModal(false)}
                className="px-5 py-2 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/10 rounded-xl font-sans font-semibold text-xs shadow-sm active:shadow-none transition"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR NOMBRE Y FOTO DEL GRUPO */}
      {showEditCrewModal && activeTribu && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1A1918]/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-[#FAF6ED] border border-[#1A1918]/10 rounded-[28px] shadow-sm p-5 sm:p-6 space-y-5 animate-in zoom-in-95 duration-200 font-sans text-[#1A1918]">
            
            <div className="flex items-center justify-between border-b border-[#1A1918]/10 pb-3">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#E6332A]" />
                <h3 className="text-base font-display font-semibold text-[#1A1918]  ">Editar tribu</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditCrewModal(false)}
                className="p-1.5 bg-[#FAF6ED] hover:bg-[#F4EEDB] text-[#1A1918] border border-[#1A1918]/10 rounded-xl shadow-sm active:shadow-none transition"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Nombre de la Tribu */}
              <div>
                <label className="text-[11px] font-mono uppercase text-[#1A1918] block mb-1.5 font-semibold tracking-wider">
                  Nombre de la tribu
                </label>
                <input
                  type="text"
                  value={editedCrewName}
                  onChange={(e) => setEditedCrewName(e.target.value)}
                  placeholder="Ej. NAO Adventure Crew"
                  className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 focus:border-[#E6332A] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1918] placeholder-[#1A1918]/40 focus:outline-none transition font-sans font-medium"
                />
              </div>

              {/* Portada de la Tribu */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-mono uppercase text-[#1A1918] font-semibold tracking-wider">
                    Portada
                  </label>
                  <label className="cursor-pointer text-[11px] font-sans font-semibold text-[#1A1918] hover:bg-[#F4EEDB] transition flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6ED] border border-[#1A1918]/10 rounded-lg shadow-sm active:shadow-none">
                    <Upload className="w-3 h-3 text-[#1A1918]" />
                    <span>Subir foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = async () => {
                            if (typeof reader.result === 'string') {
                              try {
                                const compressed = await compressCoverImage(reader.result);
                                setEditedCrewCover(compressed);
                              } catch {
                                setEditedCrewCover(reader.result);
                              }
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                
                {/* Banner Preview */}
                <div className="relative h-24 w-full rounded-xl overflow-hidden border border-[#1A1918]/10 bg-[#F4EEDB] shadow-sm">
                  {editedCrewCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={editedCrewCover} 
                      alt="Portada de la tribu" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#1A1918]/60 text-xs font-sans ">
                      <Camera className="w-5 h-5 mr-2 text-[#1A1918]/40" />
                      <span>Sin imagen</span>
                    </div>
                  )}
                </div>

                {/* Presets */}
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] font-mono text-[#1A1918]/70 font-bold shrink-0">Presets:</span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                    {[
                      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&q=80&w=800',
                      'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&q=80&w=800',
                      'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&q=80&w=800',
                      'https://images.unsplash.com/photo-1515777315835-281b94c9589f?auto=format&fit=crop&q=80&w=800',
                    ].map((imgUrl, idx) => {
                      const isSelected = editedCrewCover === imgUrl;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setEditedCrewCover(imgUrl)}
                          className={`relative w-12 h-8 rounded-lg overflow-hidden border transition shrink-0 cursor-pointer ${
                            isSelected 
                              ? 'border-[#E6332A] ring-2 ring-[#E6332A]' 
                              : 'border-[#1A1918]/10 opacity-70 hover:opacity-100'
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img 
                            src={imgUrl} 
                            alt={`Preset ${idx + 1}`} 
                            className="w-full h-full object-cover" 
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Vínculo de WhatsApp */}
              <div className="p-3.5 rounded-xl bg-[#F4EEDB] border border-[#1A1918]/10 space-y-3 shadow-sm">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-mono uppercase text-[#1A1918] font-semibold flex items-center gap-1.5">
                      <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                      <span>Chat de WhatsApp</span>
                    </label>
                    {editedCrewWhatsapp && (
                      <a
                        href={editedCrewWhatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-emerald-800 hover:underline font-mono font-bold"
                      >
                        Abrir enlace ↗
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    value={editedCrewWhatsapp}
                    onChange={(e) => setEditedCrewWhatsapp(e.target.value)}
                    placeholder="https://chat.whatsapp.com/..."
                    className="w-full bg-[#FAF6ED] border border-[#1A1918]/10 focus:border-[#E6332A] rounded-xl px-3 py-2 text-xs text-[#1A1918] placeholder-[#1A1918]/40 focus:outline-none transition font-mono"
                  />
                  <span className="text-[10px] text-[#1A1918]/60 mt-1 block font-sans">
                    Pega el enlace de invitación de tu grupo para que tus pilotos se unan con 1 toque.
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[#1A1918]/20 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs text-[#1A1918] font-bold block font-sans">Link de NAO</span>
                    <span className="text-[10px] text-[#1A1918]/60 block font-sans">Pégalo en la descripción de tu WhatsApp</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyNaoLink}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF6ED] hover:bg-[#F4EEDB] border border-[#1A1918]/10 text-[#1A1918] text-xs font-mono font-bold transition shrink-0 flex items-center gap-1.5 cursor-pointer shadow-sm active:shadow-none"
                  >
                    <Copy className="w-3 h-3 text-[#1A1918]" />
                    <span>{copiedNaoLink ? '✓ Copiado' : 'Copiar link'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1A1918]/10">
              <div>
                {activeTribu.creatorId === currentUser.id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCrew(activeTribu.id)}
                    className="px-3.5 py-2 rounded-xl text-xs font-sans font-semibold text-[#E6332A] hover:bg-[#E6332A]/10 border border-[#E6332A] shadow-sm active:shadow-none transition flex items-center gap-1.5 cursor-pointer"
                    title="Eliminar este grupo definitivamente"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar grupo</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditCrewModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-sans font-semibold text-[#1A1918] hover:bg-[#F4EEDB] border border-[#1A1918]/10 shadow-sm active:shadow-none transition"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveCrewDetails}
                  disabled={!editedCrewName.trim()}
                  className="px-5 py-2 rounded-xl bg-[#E6332A] hover:bg-[#d02c24] disabled:opacity-50 text-white text-xs font-sans font-semibold transition flex items-center gap-1.5 border border-[#1A1918]/10 shadow-sm active:shadow-none"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Guardar</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 6. MODAL: COMPARTIR PROPUESTA EN WHATSAPP CON PROTECCIÓN */}
      <ShareProposalModal
        isOpen={Boolean(sharingProposal)}
        onClose={() => setSharingProposal(null)}
        proposal={sharingProposal}
        tribu={activeTribu || (sharingProposal ? crews.find(c => c.id === sharingProposal.crewId) || null : null)}
        rodada={activeRodada || (sharingProposal ? rodadas.find(r => r.id === sharingProposal.rodadaId) || null : null)}
      />

      {/* 7. MODAL: PRIVACY GATE PARA RUTAS PRIVADAS DE LA TRIBU */}
      <RoutePrivacyGateModal
        isOpen={Boolean(privacyGateCrew)}
        onClose={() => {
          setPrivacyGateCrew(null);
          setPrivacyGateProposalId(null);
        }}
        crew={privacyGateCrew}
        proposalTitle={privacyGateProposalId ? routeProposals.find(p => p.id === privacyGateProposalId)?.title : undefined}
        onUnlocked={() => {
          if (privacyGateCrew) {
            setSelectedTribuId(privacyGateCrew.id);
            if (privacyGateProposalId) {
              setDetailProposalId(privacyGateProposalId);
            }
          }
          setPrivacyGateCrew(null);
          setPrivacyGateProposalId(null);
        }}
      />
    </div>
  );
};
