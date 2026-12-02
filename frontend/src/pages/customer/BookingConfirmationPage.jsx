import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Ticket, Download } from 'lucide-react';
import { fetchBooking } from '../../api/bookings';
import { fetchTicket, fetchTicketQrBlobUrl } from '../../api/payments';
import { formatShowDate, formatShowTime } from '../../api/theatres';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

export function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const stateTicket = location.state?.ticket || null;
  const [qrUrl, setQrUrl] = useState('');

  const { data: booking, isLoading: loadingBooking } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => fetchBooking(bookingId),
  });

  const ticketId = stateTicket?.id || booking?.ticket_id;

  const { data: ticketData } = useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: () => fetchTicket(ticketId),
    enabled: Boolean(ticketId) && !stateTicket,
  });

  const ticket = stateTicket || ticketData;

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

  if (loadingBooking) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center">
          <CheckCircle2 className="h-8 w-8 text-[#10B981]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">Booking Confirmed!</h1>
        <p className="text-sm text-[#94A3B8]">
          Your digital ticket and QR pass are ready.
        </p>
      </div>

      {ticket && (
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#30384A]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A78BFA]">
                CINEORA DIGITAL TICKET
              </p>
              <h2 className="text-xl font-extrabold text-[#F8FAFC] mt-1">{ticket.movie_title}</h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                {ticket.theatre_name} ({ticket.theatre_area}) • {ticket.screen_name}
              </p>
              <p className="text-xs text-[#10B981] mt-1">
                {formatShowDate(ticket.show_start_time, ticket.timezone)} •{' '}
                {formatShowTime(ticket.show_start_time, ticket.timezone)}
              </p>
            </div>
            <Badge variant="success" className="uppercase">
              {ticket.status}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-7 space-y-3 text-sm">
              <div>
                <p className="text-xs text-[#94A3B8]">Seats</p>
                <p className="font-bold text-[#F8FAFC]">{ticket.seats.join(', ')}</p>
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">Booking Code / Ticket Code</p>
                <p className="font-mono text-xs text-[#F8FAFC]">
                  {ticket.booking_code} • {ticket.ticket_code}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">Total Paid (Simulated)</p>
                <p className="font-bold text-[#F8FAFC]">₹{ticket.total_amount.toFixed(2)}</p>
              </div>
            </div>

            <div className="sm:col-span-5 flex flex-col items-center">
              {qrUrl ? (
                <img
                  src={qrUrl}
                  alt={`QR Code for ticket ${ticket.ticket_code}`}
                  className="h-36 w-36 rounded-xl bg-white p-2 border border-[#30384A]"
                />
              ) : (
                <div className="h-36 w-36 rounded-xl bg-[#1C2231] flex items-center justify-center text-xs text-[#94A3B8]">
                  Loading QR...
                </div>
              )}
              {qrUrl && (
                <a
                  href={qrUrl}
                  download={`${ticket.ticket_code}.png`}
                  className="inline-flex items-center gap-1 text-xs text-[#A78BFA] hover:underline mt-2"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download QR
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link to={`/tickets/${ticket.id}`} className="sm:flex-1">
              <Button variant="secondary" className="w-full">
                <Ticket className="h-4 w-4" />
                Open Full Ticket
              </Button>
            </Link>
            <Link to="/my-bookings" className="sm:flex-1">
              <Button className="w-full">View My Bookings</Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
