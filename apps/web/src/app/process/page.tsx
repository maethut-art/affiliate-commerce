import type { Metadata } from 'next';
import { ProcessBoard } from './process-board';

export const metadata: Metadata = {
  title: 'How the platform works · affiliate.commerce',
  description: 'Every process from start to finish: who does what, across every role.',
};

export default function ProcessPage() {
  return <ProcessBoard />;
}
