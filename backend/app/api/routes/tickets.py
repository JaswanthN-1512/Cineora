"""Digital Ticket, QR Code, and Manager Ticket Verification API routes."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.payment import Ticket
from app.models.user import User, UserRole
from app.schemas.payment import TicketOut, VerifyTicketRequest, VerifyTicketResponse
from app.security.dependencies import get_current_user, require_roles
from app.services.payment_service import (
    generate_qr_png_bytes,
    serialize_ticket,
    verify_and_checkin_ticket,
)

router = APIRouter(prefix="/tickets", tags=["Tickets"])


def _get_authorized_ticket(db: Session, ticket_id: int, current_user: User) -> Ticket:
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")
    if ticket.user_id != current_user.id and current_user.role not in (
        UserRole.ADMIN.value,
        UserRole.THEATRE_MANAGER.value,
    ):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    return ticket


@router.get("/{ticket_id}", response_model=TicketOut)
def get_ticket(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve digital ticket details."""
    ticket = _get_authorized_ticket(db, ticket_id, current_user)
    return serialize_ticket(db, ticket)


@router.get("/{ticket_id}/qr")
def get_ticket_qr(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate and stream the PNG QR code for a digital ticket."""
    ticket = _get_authorized_ticket(db, ticket_id, current_user)
    png_bytes = generate_qr_png_bytes(ticket.qr_token)
    return Response(content=png_bytes, media_type="image/png")


@router.post("/verify", response_model=VerifyTicketResponse)
def verify_ticket(
    payload: VerifyTicketRequest,
    current_user: User = Depends(
        require_roles([UserRole.THEATRE_MANAGER.value, UserRole.ADMIN.value])
    ),
    db: Session = Depends(get_db),
):
    """Verify a ticket code or QR token and mark it used on valid entry."""
    return verify_and_checkin_ticket(db, payload.code_or_token, current_user)
