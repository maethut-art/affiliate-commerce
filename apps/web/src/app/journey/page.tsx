import type { Metadata } from 'next';
import { JourneyBoard } from './journey-board';

export const metadata: Metadata = {
  title: 'Platform journeys · affiliate.commerce',
  description: 'Every user journey with live previews of the real pages.',
};

export default function JourneyPage() {
  return <JourneyBoard />;
}
