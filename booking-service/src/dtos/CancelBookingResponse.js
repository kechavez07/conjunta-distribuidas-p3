class CancelBookingResponse {
  constructor({ success, message, booking = null }) {
    this.success = success;
    this.message = message;
    this.booking = booking;
  }
}

module.exports = CancelBookingResponse;
