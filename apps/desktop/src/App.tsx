import { MarksProvider } from './contexts/MarksContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import { DraftsProvider } from './contexts/DraftsContext';
import { FloatingWorkspace } from './components/FloatingWorkspace';
import { NativeMarkWidget } from './components/MarkWidget';
import './types/shell';

const App = () => {
  if (window.markShell?.surface === 'widget') {
    return <NativeMarkWidget />;
  }
  return (
    <MarksProvider>
      <WorkspaceProvider>
        <DraftsProvider>
          <FloatingWorkspace />
        </DraftsProvider>
      </WorkspaceProvider>
    </MarksProvider>
  );
};

export default App;
