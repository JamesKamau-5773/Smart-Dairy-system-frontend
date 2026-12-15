import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BatchMilkLog from '../../components/operations/BatchMilkLog';
import FastMilkLog from '../../components/operations/FastMilkLog';

// "Record milk" (dashboard, herdsman, Production Log): a whole milking at once. One cow at a
// time, for a late cow or a correction, stays a tap away in the single-cow form.
export default function RecordMilk() {
  const [searchParams] = useSearchParams();
  const [showOneCow, setShowOneCow] = useState(false);
  return (
    <div className="p-4">
      <BatchMilkLog onOneCow={() => setShowOneCow(true)} />
      {showOneCow && <FastMilkLog initialDate={searchParams.get('date') ?? ''} onClose={() => setShowOneCow(false)} />}
    </div>
  );
}
