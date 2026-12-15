import { Badge } from '@/components/ui';
import { type Actor, ACTORS } from './flows';

/** A role's name in its own colour (buyer, seller, affiliate, admin). */
export const ActorBadge = ({ actor }: { actor: Actor }) => <Badge tone={ACTORS[actor].tone}>{ACTORS[actor].label}</Badge>;
