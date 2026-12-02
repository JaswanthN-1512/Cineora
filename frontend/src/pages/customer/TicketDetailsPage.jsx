import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { fetchTicket, fetchTicketQrBlobUrl } from '../../api/payments';
import { formatShowDate, formatShowTime } from '../../api/theatres';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

export function TicketDetailsPage() {
  const { ticketId } = useParams();
  const [qrUrl, setQrUrl] = useState('');

  const { data: ticket, isLoading, isError } = useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: () => fetchTicket(ticketId),
  });

  useEffect(() => {
    let url = '';
    if (!ticket?.id) return;
    fetchTicketQrBlobUrl(ticket.id)
      .then((blobUrl) => {
        url = blobUrl;
        setQrUrl(blobUrl);
      })
      .catch(() => {});
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [ticket?.id]);

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-bold text-[#F8FAFC]">Ticket not found or access denied.</p>
        <Link to="/my-bookings">
          <Button variant="secondary">Back to My Bookings</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 space-y-5">
      <Link
        to="/my-bookings"
        className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to My Bookings
      </Link>

      <Card className="p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#30384A]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">CINEORA</p>
            <h1 className="text-2xl font-extrabold text-[#F8FAFC] mt-1">{ticket.movie_title}</h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              {ticket.theatre_name} ({ticket.theatre_area}) • {ticket.screen_name}
            </p>
          </div>
          <Badge variant={ticket.status === 'valid' ? 'success' : 'pink'} className="uppercase">
            {ticket.status}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#94A3B8]">Date & Time</p>
            <p className="font-semibold text-[#F8FAFC]">
              {formatShowDate(ticket.show_start_time, ticket.timezone)}
            </p>
            <p className="text-xs text-[#10B981]">
              {formatShowTime(ticket.show_start_time, ticket.timezone)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#94A3B8]">Seats ({ticket.seat_categories.join(', ')})</p>
            <p className="font-bold text-[#F8FAFC]">{ticket.seats.join(', ')}</p>
          </div>
          <div>
            <p className="text-xs text-[#94A3B8]">Ticket Code</p>
            <p className="font-mono text-xs text-[#F8FAFC]">{ticket.ticket_code}</p>
          </div>
          <div>
            <p className="text-xs text-[#94A3B8]">Total Paid</p>
            <p className="font-bold text-[#F8FAFC]">₹{ticket.total_amount.toFixed(2)}</p>
          </div>
        </div>

        <div className="flex flex-col items-center pt-4 border-t border-dashed border-[#30384A] space-y-3">
          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`Ticket QR ${ticket.ticket_code}`}
              className="h-44 w-44 rounded-xl bg-white p-2.5"
            />
          ) : (
            <div className="h-44 w-44 rounded-xl bg-[#1C2231] flex items-center justify-center text-xs text-[#94A3B8]">
              Generating QR...
            </div>
          )}
          <p className="text-[11px] font-mono text-[#94A3B8] break-all text-center">
            {ticket.qr_token}
          </p>

          <div className="flex gap-3 pt-2">
            {qrUrl && (
              <a href={qrUrl} download={`${ticket.ticket_code}.png`}>
                <Button size="sm" variant="secondary">
                  <Download className="h-4 w-4" />
                  Download QR
                </Button>
              </a>
            )}
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print Ticket
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
