import StepScreen from '@/components/StepScreen';

export default async function StepPage({ params }) {
  const resolvedParams = await params;
  return <StepScreen stepId={resolvedParams.stepId} />;
}
