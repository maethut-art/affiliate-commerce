import type { Metadata } from 'next';
import { ProcessBoard } from './process-board';

export const metadata: Metadata = {
  title: 'How an order flows · affiliate.commerce',
  description: 'One order from start to finish: who does what, across every role.',
};

export default function ProcessPage() {
  return <ProcessBoard />;
}
