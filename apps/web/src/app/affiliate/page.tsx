import { RequireRole } from '@/components/require-role';
import { AffiliateHome } from './affiliate-home';

export default function AffiliatePage() {
  return (
    <RequireRole roles={['BUYER', 'SELLER']}>
      <AffiliateHome />
    </RequireRole>
  );
}
