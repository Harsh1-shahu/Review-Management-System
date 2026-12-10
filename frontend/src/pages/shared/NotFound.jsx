import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { Frame } from '../../components/AppShell';
import { EmptyState, Button } from '../../components/ui';

export default function NotFound() {
  return (
    <Frame>
      <div className="center-fill">
        <EmptyState icon={SearchX} title="Page not found" text="The page you opened doesn't exist or has moved."
          action={<Link to="/"><Button>Go to start</Button></Link>} />
      </div>
    </Frame>
  );
}
