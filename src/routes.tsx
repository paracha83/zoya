import { Route, Routes } from 'react-router-dom';
import { AuthGuard } from './components/guards/AuthGuard';
import BootLogin from './pages/BootLogin';
import HomeDashboard from './pages/HomeDashboard';
import LiveVoiceFocus from './pages/LiveVoiceFocus';
import CharactersLibrary from './pages/CharactersLibrary';
import CharacterEditor from './pages/CharacterEditor';
import VoiceEmotionSettings from './pages/VoiceEmotionSettings';
import GroupConversation from './pages/GroupConversation';
import SkillsHub from './pages/SkillsHub';
import WebsiteBuilder from './pages/WebsiteBuilder';
import DesignStudio from './pages/DesignStudio';
import FileExplorer from './pages/FileExplorer';
import VisualHub from './pages/VisualHub';
import BriefsSearch from './pages/BriefsSearch';
import MemoryNotesHistory from './pages/MemoryNotesHistory';
import UpdatesUpgrades from './pages/UpdatesUpgrades';
import Settings from './pages/Settings';
import NotificationSettings from './pages/NotificationSettings';
import NotFound from './pages/NotFound';

function Guarded({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<BootLogin />} />

      <Route
        path="/"
        element={
          <Guarded>
            <HomeDashboard />
          </Guarded>
        }
      />
      <Route
        path="/live"
        element={
          <Guarded>
            <LiveVoiceFocus />
          </Guarded>
        }
      />

      <Route
        path="/characters"
        element={
          <Guarded>
            <CharactersLibrary />
          </Guarded>
        }
      />
      <Route
        path="/characters/new"
        element={
          <Guarded>
            <CharacterEditor />
          </Guarded>
        }
      />
      <Route
        path="/characters/:characterId"
        element={
          <Guarded>
            <CharacterEditor />
          </Guarded>
        }
      />
      <Route
        path="/characters/:characterId/voice"
        element={
          <Guarded>
            <VoiceEmotionSettings />
          </Guarded>
        }
      />
      <Route
        path="/group"
        element={
          <Guarded>
            <GroupConversation />
          </Guarded>
        }
      />

      <Route
        path="/skills"
        element={
          <Guarded>
            <SkillsHub />
          </Guarded>
        }
      />
      <Route
        path="/skills/website-builder"
        element={
          <Guarded>
            <WebsiteBuilder />
          </Guarded>
        }
      />
      <Route
        path="/skills/website-builder/:projectId"
        element={
          <Guarded>
            <WebsiteBuilder />
          </Guarded>
        }
      />
      <Route
        path="/skills/design-studio"
        element={
          <Guarded>
            <DesignStudio />
          </Guarded>
        }
      />
      <Route
        path="/skills/files"
        element={
          <Guarded>
            <FileExplorer />
          </Guarded>
        }
      />

      <Route
        path="/visual-hub"
        element={
          <Guarded>
            <VisualHub />
          </Guarded>
        }
      />
      <Route
        path="/briefs"
        element={
          <Guarded>
            <BriefsSearch />
          </Guarded>
        }
      />
      <Route
        path="/memory"
        element={
          <Guarded>
            <MemoryNotesHistory />
          </Guarded>
        }
      />
      <Route
        path="/updates"
        element={
          <Guarded>
            <UpdatesUpgrades />
          </Guarded>
        }
      />
      <Route
        path="/settings"
        element={
          <Guarded>
            <Settings />
          </Guarded>
        }
      />
      <Route
        path="/settings/notifications"
        element={
          <Guarded>
            <NotificationSettings />
          </Guarded>
        }
      />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
