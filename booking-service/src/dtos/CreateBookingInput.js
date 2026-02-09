class CreateBookingInput {
  constructor({ fecha, servicio }) {
    this.fecha = fecha;
    this.servicio = servicio;
  }

  validate() {
    const errors = [];
    if (!this.fecha) errors.push('La fecha es obligatoria');
    if (!this.servicio || this.servicio.trim() === '') errors.push('El servicio es obligatorio');
    return errors;
  }
}

module.exports = CreateBookingInput;
