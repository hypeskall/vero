"use client";
import React, { useState, useEffect, useCallback } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { screenSpring } from "@/components/ui/motion";
import { useInertRef } from "@/components/ui/useInertRef";
import { MobileFrame } from "@/components/frame/MobileFrame";
import { BottomTabBar, TabId } from "@/components/navigation/BottomTabBar";
import { AccountsDrawer } from "@/components/home/AccountsDrawer";
import { AddMoneyModal } from "@/components/add-money/AddMoneyModal";
import { ContactListModal } from "@/components/transfer/ContactListModal";
import { ExchangeModal } from "@/components/exchange/ExchangeModal";
import { TransactionDetailSheet } from "@/components/home/TransactionDetailSheet";
import { InvestScreen } from "@/components/invest/InvestScreen";
import { CryptoScreen } from "@/components/crypto/CryptoScreen";
import { HubScreen } from "@/components/hub/HubScreen";
import { GodModeDrawer } from "@/components/godmode/GodModeDrawer";
import { TabScenes } from "@/components/navigation/TabScenes";
import { useRevolutStore } from "@/store/useRevolutStore";
import { BillsHome } from "@/components/home/BillsHome";
import { PersonalHome } from "@/components/home/PersonalHome";
import { HomeToolsSheet } from "@/components/home/HomeToolsSheet";
import { ReferenceWallet } from "@/components/cards/ReferenceWallet";
import {
  PresentationPanels,
  NotificationToast,
} from "@/components/home/PresentationPanels";
import { CreditScreen } from "@/components/credit/CreditScreen";
import { ContactChatScreen } from "@/components/transfer/ContactChatScreen";
import { WelcomeScreen } from "@/components/home/WelcomeScreen";
export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [mounted, setMounted] = useState(false);
  const [welcoming, setWelcoming] = useState(true);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const finishWelcome = useCallback(() => setWelcoming(false), []);
  const {
    selectedContactForTransfer,
    isAddMoneyOpen,
    isExchangeOpen,
    isTransferOpen,
    isGodModeOpen,
    selectedTransactionDetail,
    homeTool,
    homeAccount,
    uiPanel,
    panelParents,
    walletOpen,
    isAccountsDrawerOpen,
    screenOverlayOpen,
    setHomeTool,
    setWalletOpen,
  } = useRevolutStore();
  const isGlobalModalActive =
    appearanceOpen ||
    !!selectedContactForTransfer ||
    isAddMoneyOpen ||
    isExchangeOpen ||
    isTransferOpen ||
    isGodModeOpen ||
    !!selectedTransactionDetail ||
    !!uiPanel ||
    walletOpen ||
    isAccountsDrawerOpen;

  const localBillsTool = activeTab === "home" && homeAccount === "bills";
  const mainBlocked =
    isGlobalModalActive || (!!homeTool && !localBillsTool) || welcoming;
  const mainRef = useInertRef(mainBlocked);
  useEffect(() => {
    setMounted(true);
    useRevolutStore.getState().processScheduledPayments();
    const timer = window.setInterval(
      () => useRevolutStore.getState().processScheduledPayments(),
      30000,
    );
    return () => window.clearInterval(timer);
  }, []);
  const handleTabChange = (tab: TabId) => {
    if (homeTool === "more") setHomeTool(null);
    setActiveTab(tab);
  };
  if (!mounted) {
    return (
      <MobileFrame>
        <div className="welcome-screen" aria-label="Loading app"><strong className="launch-word">Revo Demo</strong></div>
      </MobileFrame>
    );
  }
  return (
    <MotionConfig reducedMotion="user" transition={screenSpring}>
      <MobileFrame>
        <main
          aria-hidden={mainBlocked}
          ref={mainRef}
          className="flex-1 flex flex-col w-full h-full relative overflow-hidden z-10"
        >
          <TabScenes
            active={activeTab}
            render={(tab) => {
              switch (tab) {
                case "home":
                  return homeAccount === "bills" ? (
                    <BillsHome onNavigate={handleTabChange} />
                  ) : (
                    <PersonalHome welcoming={welcoming} onNavigate={handleTabChange} />
                  );
                case "credit":
                  return <CreditScreen />;
                case "invest":
                  return <InvestScreen />;
                case "transfer":
                  return <ContactListModal isTabMode />;
                case "cards":
                  return <CryptoScreen />;
                case "hub":
                  return <HubScreen />;
              }
            }}
          />
        </main>
        {/* Keep the dock in place behind full-screen panels. */}
        <BottomTabBar
          activeTab={activeTab}
          blocked={mainBlocked}
          onTabChange={handleTabChange}
          hidden={
            isAccountsDrawerOpen ||
            isGodModeOpen ||
            appearanceOpen ||
            !!selectedTransactionDetail ||
            screenOverlayOpen ||
            welcoming
          }
        />
        {/* Global Bottom Sheets & Modals */}
        <AccountsDrawer onCredit={() => handleTabChange("credit")} />
        {isAddMoneyOpen && <AddMoneyModal />}
        {isTransferOpen && <ContactListModal covered={!!selectedContactForTransfer || (!!uiPanel && uiPanel !== "profile")} />}
        {selectedContactForTransfer && (
          <ContactChatScreen
            key={selectedContactForTransfer.id}
            contact={selectedContactForTransfer}
            onBack={() =>
              useRevolutStore.getState().setSelectedContactForTransfer(null)
            }
          />
        )}
        <ExchangeModal key={isExchangeOpen ? "exchange-open" : "exchange-closed"} />
        <TransactionDetailSheet key={selectedTransactionDetail?.id || "no-transaction"} />
        <GodModeDrawer key={isGodModeOpen ? "secret-open" : "secret-closed"} />
        {!(activeTab === "home" && homeAccount === "bills") && (
          <HomeToolsSheet
            tool={homeTool}
            onClose={() => setHomeTool(null)}
            onSelectTool={setHomeTool}
            onOpenWallet={() => setWalletOpen(true)}
            onNavigatePoints={() => handleTabChange("hub")}
            onThemeOpenChange={setAppearanceOpen}
          />
        )}
        {walletOpen && <ReferenceWallet />}
        {uiPanel && [...panelParents, uiPanel].map((panel, index) => {
          const covered = index < panelParents.length ||
            (panel === "profile" && (isTransferOpen || walletOpen));
          return (
            <div
              key={panel}
              className="absolute inset-0 pointer-events-none [&>*]:pointer-events-auto"
              style={{ zIndex: panel === "profile" ? 55 : 85 + index }}
              aria-hidden={covered}
              ref={(node) => { if (node) node.inert = covered; }}
            >
              <PresentationPanels panel={panel} />
            </div>
          );
        })}
        <NotificationToast />
        <AnimatePresence>
          {welcoming && <WelcomeScreen onDone={finishWelcome} />}
        </AnimatePresence>
      </MobileFrame>
    </MotionConfig>
  );
}
