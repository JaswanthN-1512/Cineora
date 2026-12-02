import { Link } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import { Button } from '../../components/common/UI';

export function PlaceholderPage({ title, description, phase }) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center">
          <Construction className="h-6 w-6 text-[#8B5CF6]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC]">{title}</h1>
        <p className="text-sm sm:text-base text-[#94A3B8] max-w-lg mx-auto">
          {description}
        </p>
        {phase && (
          <p className="text-xs font-medium text-[#A78BFA]">
            Scheduled for {phase}
          </p>
        )}
        <div className="pt-2">
          <Link to="/">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
