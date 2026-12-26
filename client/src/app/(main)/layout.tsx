import { MainNav } from "@/components/layout/main-nav";
import { MusicPlayer } from "@/components/layout/music-player";
import { KeeperDialog } from "@/components/sections/keeper-dialog";
import { Announcer, Toast } from "@/components/ui/toast";
import "@/styles/app";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="app">
      <MainNav />
      {children}
      <KeeperDialog />
      <MusicPlayer />
      <Toast />
      <Announcer />
    </div>
  );
}
