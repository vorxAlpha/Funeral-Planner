export const STEPS = [
  { id: '1', title: 'Immediate Arrangements' },
  { id: '2', title: 'Funeral Home' },
  { id: '3', title: 'Cultural & Religious Wishes' },
  { id: '4', title: 'Service Planning' },
  { id: '5', title: 'Burial / Cremation' },
  { id: '6', title: 'Legal & Paperwork' },
  { id: '7', title: 'Family Coordination' },
  { id: '8', title: 'Ceremony Day Plan' },
  { id: '9', title: 'Aftercare' },
  { id: '10', title: 'Consolation Feast' }
];

export function getStepTitle(stepId) {
  const step = STEPS.find((item) => item.id === String(stepId));
  return step ? step.title : 'Unknown Step';
}
