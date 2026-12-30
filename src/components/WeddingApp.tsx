"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BedDouble,
  Bell,
  Calendar,
  Car,
  CheckSquare,
  FileBarChart,
  FolderLock,
  Home,
  Image as ImageIcon,
  IndianRupee,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Mic,
  Settings,
  Store,
  UserCheck,
  Users,
  Utensils,
  X,
} from "lucide-react";
import type { SectionId, WorkspaceData } from "@/types/wedding";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";
import LoginView from "@/components/LoginView";
import DashboardSection from "@/components/sections/DashboardSection";
import { GuestsSection, RoomsSection } from "@/components/sections/GuestsAndRooms";
import {
  EventsSection,
  InvitationsSection,
} from "@/components/sections/EventsAndInvitations";
import {
  ExpensesSection,
  FamilySection,
  TasksSection,
  VendorsSection,
} from "@/components/sections/OperationsSections";
import {
  GallerySection,
  ReportsSection,
  SettingsSection,
} from "@/components/sections/MediaAndAdminSections";
import {
  CateringSection,
  ControlCentreSection,
  DocumentVaultSection,
  NotificationsDrawer,
  TransportSection,
  WhatsAppSection,
} from "@/components/sections/Phase3Sections";
import {
  AddEventModal,
  AddExpenseModal,
  AddGuestModal,
  AddVendorModal,
  AssignRoomModal,
  SendInvitationModal,
} from "@/components/Modals";

export default function WeddingApp() {
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<SectionId>("dashboard");
  const [simpleMode, setSimpleMode] = useState(true);
  const [lang, setLang] = useState<Lang>("en");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [toast, setToast] = useState("");
  const [quickModal, setQuickModal] = useState<
    null | "guest" | "room" | "event" | "vendor" | "invite" | "expense"
  >(null);
  const [selectedRoomId, setSelectedRoomId] = useState<number | undefined>(undefined);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }, []);

  const fetchWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace", { cache: "no-store" });
      if (res.status === 401) {
        setData(null);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as WorkspaceData;
        setData(json);
        setSimpleMode(
          json.user.simpleModeDefault !== undefined ? json.user.simpleModeDefault : true
        );
        setLang(json.user.preferredLang);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  async function updateUserPrefs(nextSimple: boolean, nextLang: Lang) {
    setSimpleMode(nextSimple);
    setLang(nextLang);
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        simpleModeDefault: nextSimple,
        preferredLang: nextLang,
      }),
    });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setData(null);
    setActiveSection("dashboard");
  }

  function startVoiceNavigation() {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice navigation is not supported in this browser.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
    setListeningVoice(true);
    rec.onresult = (ev) => {
      const spoken = ev.results[0][0].transcript.toLowerCase();
      const map: [string[], SectionId][] = [
        [["dashboard", "home", "मुख्य"], "dashboard"],
        [["control", "live", "operations"], "control-centre"],
        [["guest", "मेहमान", "अतिथि"], "guests"],
        [["room", "hotel", "कमरे"], "rooms"],
        [["event", "ritual", "कार्यक्रम"], "events"],
        [["transport", "car", "bus", "pickup"], "transport"],
        [["food", "catering", "menu"], "catering"],
        [["vendor", "वेंडर"], "vendors"],
        [["invite", "patrika", "निमंत्रण"], "invitations"],
        [["whatsapp"], "whatsapp"],
        [["expense", "budget", "खर्च"], "expenses"],
        [["family", "परिवार"], "family"],
        [["task", "checklist"], "tasks"],
        [["vault", "document", "pdf"], "vault"],
        [["gallery", "photo", "फोटो"], "gallery"],
        [["report", "analytics"], "reports"],
        [["setting", "सेटिंग"], "settings"],
      ];
      const match = map.find(([keys]) => keys.some((k) => spoken.includes(k)));
      if (match) {
        setActiveSection(match[1]);
        showToast(`Opened ${match[1].replace("-", " ")} (Voice: "${spoken}")`);
      } else {
        showToast(`Heard "${spoken}". Try saying Guests, Rooms, or Events.`);
      }
    };
    rec.onerror = () => {
      setListeningVoice(false);
      showToast("Could not hear voice command.");
    };
    rec.onend = () => setListeningVoice(false);
    rec.start();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
        <p className="font-serif text-2xl tracking-wide text-[#A1A1A1]">VIVAH</p>
      </div>
    );
  }

  if (!data) {
    return <LoginView onSuccess={fetchWorkspace} />;
  }

  const t = TRANSLATIONS[lang];
  const role = data.user.role;

  const allNavItems: {
    id: SectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    simple: boolean;
    roles: string[];
  }[] = [
    {
      id: "dashboard",
      label: t.nav.dashboard,
      icon: Home,
      simple: true,
      roles: ["Wedding Owner", "Family Administrator", "Family Member", "Guest", "Vendor"],
    },
    {
      id: "control-centre",
      label: lang === "hi" ? "लाइव कंट्रोल सेंटर" : "Control Centre",
      icon: Activity,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "guests",
      label: t.nav.guests,
      icon: Users,
      simple: true,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "rooms",
      label: t.nav.rooms,
      icon: BedDouble,
      simple: true,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "events",
      label: t.nav.events,
      icon: Calendar,
      simple: true,
      roles: ["Wedding Owner", "Family Administrator", "Family Member", "Guest", "Vendor"],
    },
    {
      id: "transport",
      label: lang === "hi" ? "वाहन और पिकअप" : "Transport",
      icon: Car,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "catering",
      label: lang === "hi" ? "भोजन और मेन्यू" : "Food & Catering",
      icon: Utensils,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "vendors",
      label: t.nav.vendors,
      icon: Store,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member", "Vendor"],
    },
    {
      id: "invitations",
      label: t.nav.invitations,
      icon: Mail,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member", "Guest"],
    },
    {
      id: "whatsapp",
      label: lang === "hi" ? "संदेश भेजें" : "Send Message",
      icon: MessageCircle,
      simple: true,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "expenses",
      label: t.nav.expenses,
      icon: IndianRupee,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator"],
    },
    {
      id: "family",
      label: t.nav.family,
      icon: UserCheck,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "tasks",
      label: t.nav.tasks,
      icon: CheckSquare,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member", "Vendor"],
    },
    {
      id: "vault",
      label: lang === "hi" ? "दस्तावेज़ वॉल्ट" : "Document Vault",
      icon: FolderLock,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "gallery",
      label: t.nav.gallery,
      icon: ImageIcon,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member", "Guest", "Vendor"],
    },
    {
      id: "reports",
      label: t.nav.reports,
      icon: FileBarChart,
      simple: false,
      roles: ["Wedding Owner", "Family Administrator", "Family Member"],
    },
    {
      id: "settings",
      label: t.nav.settings,
      icon: Settings,
      simple: true,
      roles: ["Wedding Owner", "Family Administrator", "Family Member", "Guest", "Vendor"],
    },
  ];

  const visibleNav = allNavItems.filter(
    (item) => item.roles.includes(role) && (!simpleMode || item.simple)
  );

  const mobileBottomNav = visibleNav.slice(0, 4);

  return (
    <div
      className={`min-h-screen bg-[#080808] text-white flex flex-col lg:flex-row ${
        simpleMode ? "text-lg" : "text-base"
      }`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#111111] border-r border-[#262626] no-print">
        <div className="px-6 py-6 border-b border-[#262626]">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#A1A1A1]">
            {t.appTagline}
          </p>
          <h1 className="font-serif text-3xl text-white mt-1">{t.appName}</h1>
          <p className="text-xs text-[#A1A1A1] mt-2 truncate">
            {data.user.fullName} • {data.user.role}
          </p>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full min-h-[48px] px-4 rounded-xl flex items-center gap-3 text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-white text-[#080808] font-semibold"
                    : "text-[#A1A1A1] hover:text-white hover:bg-[#171717]"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className={simpleMode ? "text-lg" : "text-sm sm:text-base"}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#262626]">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen pb-24 lg:pb-8">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 bg-[#080808]/95 backdrop-blur-xs border-b border-[#262626] px-3 sm:px-8 py-3 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <span className="lg:hidden font-serif text-lg sm:text-xl font-semibold text-white shrink-0">
              {t.appName}
            </span>
            <span className="hidden sm:inline-block text-sm text-[#A1A1A1] truncate">
              {t.welcome}, <strong className="text-white">{data.user.fullName}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={startVoiceNavigation}
              className={`min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-[44px] px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm border flex items-center justify-center gap-1.5 cursor-pointer ${
                listeningVoice
                  ? "bg-white text-[#080808] border-white font-semibold"
                  : "bg-[#171717] text-white border-[#2E2E2E] hover:border-white"
              }`}
              aria-label="Voice navigation"
              title="Voice Navigation"
            >
              <Mic className="w-4 h-4" />
              <span className="hidden md:inline">
                {listeningVoice ? "Listening..." : "Voice"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-[44px] px-2.5 sm:px-3 rounded-xl bg-[#171717] text-white border border-[#2E2E2E] hover:border-white flex items-center justify-center cursor-pointer"
              aria-label="Reminders and notifications"
            >
              <Bell className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => updateUserPrefs(!simpleMode, lang)}
              className={`min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                simpleMode
                  ? "bg-white text-[#080808] border-white"
                  : "bg-[#171717] text-white border-[#2E2E2E] hover:border-white"
              }`}
            >
              {simpleMode ? "All Tools" : "Simple"}
            </button>

            <button
              type="button"
              onClick={() => updateUserPrefs(simpleMode, lang === "en" ? "hi" : "en")}
              className="min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl text-xs sm:text-sm font-medium bg-[#171717] text-white border border-[#2E2E2E] hover:border-white cursor-pointer"
            >
              {lang === "en" ? "हिंदी" : "EN"}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#171717] border border-[#2E2E2E] text-white"
              aria-label={t.logout}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Active Section */}
        <main className="flex-1 px-3 sm:px-8 py-3 sm:py-6 max-w-6xl w-full mx-auto overflow-x-hidden">
          {activeSection === "dashboard" && (
            <DashboardSection
              data={data}
              simpleMode={simpleMode}
              lang={lang}
              onNavigate={setActiveSection}
              onQuickAction={(action) => {
                setSelectedRoomId(undefined);
                setQuickModal(action);
              }}
            />
          )}
          {activeSection === "control-centre" && (
            <ControlCentreSection data={data} />
          )}
          {activeSection === "transport" && (
            <TransportSection
              data={data}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "catering" && (
            <CateringSection
              data={data}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "whatsapp" && (
            <WhatsAppSection data={data} onToast={showToast} />
          )}
          {activeSection === "vault" && (
            <DocumentVaultSection
              data={data}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "guests" && (
            <GuestsSection
              data={data}
              simpleMode={simpleMode}
              onAddGuest={() => setQuickModal("guest")}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "rooms" && (
            <RoomsSection
              data={data}
              onAssignRoom={(roomId) => {
                setSelectedRoomId(roomId);
                setQuickModal("room");
              }}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "events" && (
            <EventsSection
              data={data}
              lang={lang}
              onAddEvent={() => setQuickModal("event")}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "vendors" && (
            <VendorsSection
              data={data}
              onAddVendor={() => setQuickModal("vendor")}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "invitations" && (
            <InvitationsSection
              data={data}
              onSendInvitation={() => setQuickModal("invite")}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "expenses" && (
            <ExpensesSection
              data={data}
              onAddExpense={() => setQuickModal("expense")}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "family" && (
            <FamilySection
              data={data}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "tasks" && (
            <TasksSection
              data={data}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "gallery" && (
            <GallerySection
              data={data}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
          {activeSection === "reports" && (
            <ReportsSection data={data} onToast={showToast} />
          )}
          {activeSection === "settings" && (
            <SettingsSection
              data={data}
              simpleMode={simpleMode}
              lang={lang}
              onToggleSimpleMode={(val) => updateUserPrefs(val, lang)}
              onChangeLang={(val) => updateUserPrefs(simpleMode, val)}
              onRefresh={fetchWorkspace}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 even columns) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#111111] border-t border-[#262626] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 no-print"
      >
        {mobileBottomNav.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`min-h-[50px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-1 ${
                active ? "text-white font-semibold bg-[#1B1B1B]" : "text-[#A1A1A1]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] truncate max-w-full">
                {item.id === "dashboard" ? (lang === "hi" ? "होम" : "Home") : item.label}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`min-h-[50px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-1 ${
            mobileMenuOpen ? "text-white font-semibold bg-[#1B1B1B]" : "text-[#A1A1A1]"
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[11px]">{lang === "hi" ? "और" : "More"}</span>
        </button>
      </nav>

      {/* Mobile Full Section Sheet */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/85 flex flex-col justify-end no-print">
          <div className="bg-[#111111] border-t border-[#2E2E2E] rounded-t-2xl p-5 max-h-[80vh] overflow-y-auto space-y-2">
            <div className="flex items-center justify-between pb-3 border-b border-[#262626]">
              <p className="font-serif text-xl text-white">All Sections</p>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[52px] px-3 rounded-xl flex items-center gap-2.5 text-left border ${
                      active
                        ? "bg-white text-[#080808] border-white font-semibold"
                        : "bg-[#171717] text-white border-[#262626]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-xs sm:text-sm leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Action Modals */}
      {quickModal === "guest" && (
        <AddGuestModal
          rooms={data.rooms}
          onClose={() => setQuickModal(null)}
          onSaved={(msg) => {
            setQuickModal(null);
            showToast(msg);
            fetchWorkspace();
          }}
        />
      )}
      {quickModal === "room" && (
        <AssignRoomModal
          guests={data.guests}
          rooms={data.rooms}
          defaultRoomId={selectedRoomId}
          onClose={() => setQuickModal(null)}
          onSaved={(msg) => {
            setQuickModal(null);
            showToast(msg);
            fetchWorkspace();
          }}
        />
      )}
      {quickModal === "event" && (
        <AddEventModal
          onClose={() => setQuickModal(null)}
          onSaved={(msg) => {
            setQuickModal(null);
            showToast(msg);
            fetchWorkspace();
          }}
        />
      )}
      {quickModal === "vendor" && (
        <AddVendorModal
          events={data.events}
          onClose={() => setQuickModal(null)}
          onSaved={(msg) => {
            setQuickModal(null);
            showToast(msg);
            fetchWorkspace();
          }}
        />
      )}
      {quickModal === "invite" && (
        <SendInvitationModal
          guests={data.guests}
          onClose={() => setQuickModal(null)}
          onSaved={(msg) => {
            setQuickModal(null);
            showToast(msg);
            fetchWorkspace();
          }}
        />
      )}
      {quickModal === "expense" && (
        <AddExpenseModal
          onClose={() => setQuickModal(null)}
          onSaved={(msg) => {
            setQuickModal(null);
            showToast(msg);
            fetchWorkspace();
          }}
        />
      )}

      {notificationsOpen && (
        <NotificationsDrawer
          data={data}
          onClose={() => setNotificationsOpen(false)}
        />
      )}

      {/* Clear Confirmation Toast (positioned at top on mobile to avoid bottom badge overlap) */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 lg:top-auto lg:bottom-6 right-3 sm:right-6 z-50 bg-white text-[#080808] px-5 py-3 rounded-xl shadow-2xl font-semibold text-sm sm:text-base border border-[#E5E5E5]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
