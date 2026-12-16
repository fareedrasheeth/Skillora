import { RouteFallback } from '../../src/features/professional/components.js';

export default function ProfessionalNotFoundScreen() {
  return (
    <RouteFallback
      title="Page not found"
      message="The link may be incorrect or the preview item may no longer be available."
      href="/professional"
      actionLabel="Return to Today"
    />
  );
}
