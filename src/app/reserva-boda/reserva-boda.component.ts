import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import emailjs from '@emailjs/browser';
import { supabase } from '../supabase.client';

export type TripType = 'redondo' | 'ida' | 'regreso';
export type VehicleId = 'Sedan' | 'SUV' | 'Small Van';

interface VehiclePricing {
  id: VehicleId;
  name: string;
  maxPax: number;
  modelsEn: string;
  modelsEs: string;
  luggageEn: string;
  luggageEs: string;
  carryOnOnly?: boolean;
  baseSencillo: number;
  baseRedondo: number;
}

interface QuoteBreakdown {
  subtotal: number;
  iva: number;
  total: number;
}

const IVA_RATE = 0.16;

@Component({
  selector: 'app-reserva-boda',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './reserva-boda.component.html',
  styleUrl: './reserva-boda.component.css'
})
export class ReservaBodaComponent implements OnInit {
  reservaForm!: FormGroup;
  lang: 'en' | 'es' = 'en';
  loading = false;
  pagoIniciado = false;
  showSuccessModal = false;
  errorMessage = '';

  eventoSlug = 'maria-donal-2027';
  returnUrl = 'https://mydwedding.vancity.mx/';
  reservaGeneradaId: string | null = null;

  readonly fechasIda = [
    {
      value: '2027-01-08',
      labelEn: 'Friday, January 8, 2027',
      labelEs: 'Viernes, 8 de enero de 2027'
    },
    {
      value: '2027-01-09',
      labelEn: 'Saturday, January 9, 2027',
      labelEs: 'Sábado, 9 de enero de 2027'
    }
  ];

  readonly fechasRegreso = [
    {
      value: '2027-01-09',
      labelEn: 'Saturday, January 9, 2027',
      labelEs: 'Sábado, 9 de enero de 2027'
    },
    {
      value: '2027-01-10',
      labelEn: 'Sunday, January 10, 2027',
      labelEs: 'Domingo, 10 de enero de 2027'
    }
  ];

  readonly origenIda = 'Hotel Camino Real Polanco, CDMX';
  readonly destinoIda = 'Hacienda Vista Hermosa, Cuernavaca';
  readonly origenRegreso = 'Hacienda Vista Hermosa, Cuernavaca';
  readonly destinosRegreso = [
    {
      value: 'Mexico City International Airport (AICM)',
      labelEn: 'Mexico City International Airport (AICM)',
      labelEs: 'Aeropuerto Internacional de la CDMX (AICM)'
    },
    {
      value: 'Hotel Camino Real Polanco, CDMX',
      labelEn: 'Hotel Camino Real Polanco, Mexico City',
      labelEs: 'Hotel Camino Real Polanco, CDMX'
    }
  ];

  readonly vehiculos: VehiclePricing[] = [
    {
      id: 'Sedan',
      name: 'Sedán',
      maxPax: 3,
      modelsEn: 'Corolla, Prius or similar',
      modelsEs: 'Corolla, Prius o similar',
      luggageEn: '3 suitcases',
      luggageEs: '3 maletas',
      baseSencillo: 5824.0,
      baseRedondo: 10400.0
    },
    {
      id: 'SUV',
      name: 'SUV',
      maxPax: 5,
      modelsEn: 'Highlander, Sienna or similar',
      modelsEs: 'Highlander, Sienna o similar',
      luggageEn: '4 suitcases',
      luggageEs: '4 maletas',
      baseSencillo: 7840.0,
      baseRedondo: 14000.0
    },
    {
      id: 'Small Van',
      name: 'Small Van',
      maxPax: 11,
      modelsEn: 'Toyota Hiace or similar',
      modelsEs: 'Toyota Hiace o similar',
      luggageEn: 'Carry-on luggage only',
      luggageEs: 'Solo equipaje de mano',
      carryOnOnly: true,
      baseSencillo: 7687.68,
      baseRedondo: 13728.0
    }
  ];

  opcionesPasajeros: number[] = [1, 2, 3];

  readonly codigosPais = [
    { code: '+52', label: '🇲🇽 +52 (MX)' },
    { code: '+1', label: '🇺🇸 +1 (US/CA)' },
    { code: '+44', label: '🇬🇧 +44 (UK)' },
    { code: '+353', label: '🇮🇪 +353 (IE)' },
    { code: '+34', label: '🇪🇸 +34 (ES)' },
    { code: '+33', label: '🇫🇷 +33 (FR)' },
    { code: '+49', label: '🇩🇪 +49 (DE)' },
    { code: '+39', label: '🇮🇹 +39 (IT)' },
    { code: '+61', label: '🇦🇺 +61 (AU)' },
    { code: '+57', label: '🇨🇴 +57 (CO)' },
    { code: '+54', label: '🇦🇷 +54 (AR)' },
    { code: '+56', label: '🇨🇱 +56 (CL)' }
  ];

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.reservaForm = this.fb.group({
      tipoViaje: ['redondo' as TripType, Validators.required],
      vehiculo: ['Sedan' as VehicleId, Validators.required],
      pasajeros: [2, [Validators.required, Validators.min(1)]],
      fechaIda: ['2027-01-08', Validators.required],
      horaIda: ['12:00', Validators.required],
      fechaRegreso: ['2027-01-10', Validators.required],
      destinoRegreso: ['Mexico City International Airport (AICM)', Validators.required],
      horaRegreso: ['11:00', Validators.required],
      aerolinea: [''],
      numeroVuelo: [''],
      nombre: ['', Validators.required],
      apellido: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      codigoPais: ['+52', Validators.required],
      telefono: ['', Validators.required],
      notas: ['']
    });

    this.leerParametrosUrl();
    this.route.queryParamMap.subscribe(() => {
      this.leerParametrosUrl();
      this.actualizarOpcionesPasajeros(this.vehiculoActual);
      this.cdr.detectChanges();
    });
    this.actualizarValidadoresTrayecto(this.tipoViajeActual);
    this.actualizarOpcionesPasajeros(this.vehiculoActual);

    this.reservaForm.get('tipoViaje')?.valueChanges.subscribe((tipo: TripType) => {
      this.actualizarValidadoresTrayecto(tipo);
    });

    this.reservaForm.get('vehiculo')?.valueChanges.subscribe((vehiculo: VehicleId) => {
      this.actualizarOpcionesPasajeros(vehiculo);
    });

    this.verificarPagoOpenpay();
  }

  private leerParametrosUrl(): void {
    const params = this.route.snapshot.queryParamMap;
    const browserParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const getParam = (key: string) => params.get(key) || browserParams?.get(key) || null;

    const langParam = getParam('lang');
    if (langParam === 'es' || langParam === 'en') {
      this.lang = langParam;
    }

    const eventoParam = getParam('evento');
    if (eventoParam) {
      this.eventoSlug = eventoParam;
    }

    const returnParam = getParam('returnUrl');
    if (returnParam && this.esUrlRetornoSegura(returnParam)) {
      this.returnUrl = returnParam;
    } else if (typeof localStorage !== 'undefined') {
      const savedReturn = localStorage.getItem('reserva_boda_md_return_url');
      if (savedReturn && this.esUrlRetornoSegura(savedReturn)) {
        this.returnUrl = savedReturn;
      }
    }

    const vehiculoParam = getParam('vehiculo');
    if (vehiculoParam) {
      const normalizado = vehiculoParam.trim().toLowerCase().replace(/á/g, 'a');
      const match = this.vehiculos.find(
        (v) =>
          v.id.toLowerCase() === normalizado ||
          v.name.toLowerCase().replace(/á/g, 'a') === normalizado
      );
      if (match) {
        this.reservaForm.patchValue({ vehiculo: match.id }, { emitEvent: false });
      }
    }
  }

  private esUrlRetornoSegura(urlStr: string): boolean {
    try {
      const parsed = new URL(urlStr);
      return (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'vancity.mx' || parsed.hostname.endsWith('.vancity.mx'))
      );
    } catch {
      return false;
    }
  }

  get tipoViajeActual(): TripType {
    return (this.reservaForm?.get('tipoViaje')?.value as TripType) || 'redondo';
  }

  get vehiculoActual(): VehicleId {
    return (this.reservaForm?.get('vehiculo')?.value as VehicleId) || 'Sedan';
  }

  get incluyeIda(): boolean {
    return this.tipoViajeActual === 'redondo' || this.tipoViajeActual === 'ida';
  }

  get incluyeRegreso(): boolean {
    return this.tipoViajeActual === 'redondo' || this.tipoViajeActual === 'regreso';
  }

  get regresoEsAeropuerto(): boolean {
    return (this.reservaForm?.get('destinoRegreso')?.value || '').includes('AICM');
  }

  get cotizacionActual(): QuoteBreakdown {
    return this.calcularDesglose(this.vehiculoActual, this.tipoViajeActual);
  }

  seleccionarTipoViaje(tipo: TripType): void {
    this.reservaForm.patchValue({ tipoViaje: tipo });
  }

  seleccionarVehiculo(vehiculoId: VehicleId): void {
    this.reservaForm.patchValue({ vehiculo: vehiculoId });
  }

  calcularDesglose(vehiculoId: VehicleId, tipo: TripType): QuoteBreakdown {
    const unit = this.vehiculos.find((v) => v.id === vehiculoId) || this.vehiculos[0];
    const subtotal = tipo === 'redondo' ? unit.baseRedondo : unit.baseSencillo;
    const total = Math.round(subtotal * (1 + IVA_RATE) * 100) / 100;
    const iva = Math.round((total - subtotal) * 100) / 100;
    return { subtotal, iva, total };
  }

  precioTotalVehiculo(vehiculoId: VehicleId): number {
    return this.calcularDesglose(vehiculoId, this.tipoViajeActual).total;
  }

  private actualizarValidadoresTrayecto(tipo: TripType): void {
    const fechaIdaCtrl = this.reservaForm.get('fechaIda');
    const horaIdaCtrl = this.reservaForm.get('horaIda');
    const fechaRegresoCtrl = this.reservaForm.get('fechaRegreso');
    const horaRegresoCtrl = this.reservaForm.get('horaRegreso');
    const destinoRegresoCtrl = this.reservaForm.get('destinoRegreso');

    if (tipo === 'redondo' || tipo === 'ida') {
      fechaIdaCtrl?.setValidators([Validators.required]);
      horaIdaCtrl?.setValidators([Validators.required]);
    } else {
      fechaIdaCtrl?.clearValidators();
      horaIdaCtrl?.clearValidators();
    }

    if (tipo === 'redondo' || tipo === 'regreso') {
      fechaRegresoCtrl?.setValidators([Validators.required]);
      horaRegresoCtrl?.setValidators([Validators.required]);
      destinoRegresoCtrl?.setValidators([Validators.required]);
    } else {
      fechaRegresoCtrl?.clearValidators();
      horaRegresoCtrl?.clearValidators();
      destinoRegresoCtrl?.clearValidators();
    }

    fechaIdaCtrl?.updateValueAndValidity({ emitEvent: false });
    horaIdaCtrl?.updateValueAndValidity({ emitEvent: false });
    fechaRegresoCtrl?.updateValueAndValidity({ emitEvent: false });
    horaRegresoCtrl?.updateValueAndValidity({ emitEvent: false });
    destinoRegresoCtrl?.updateValueAndValidity({ emitEvent: false });
  }

  private actualizarOpcionesPasajeros(vehiculoId: VehicleId): void {
    const unit = this.vehiculos.find((v) => v.id === vehiculoId) || this.vehiculos[0];
    this.opcionesPasajeros = Array.from({ length: unit.maxPax }, (_, i) => i + 1);

    const paxActual = Number(this.reservaForm.get('pasajeros')?.value || 1);
    if (paxActual > unit.maxPax) {
      this.reservaForm.patchValue({ pasajeros: unit.maxPax }, { emitEvent: false });
    }
  }

  soloNumeros(event: KeyboardEvent): void {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode !== 32) {
      event.preventDefault();
    }
  }

  private formatearFechaCorta(iso: string, idioma: 'en' | 'es'): string {
    if (iso === '2027-01-08') return idioma === 'en' ? 'Jan 8' : '8 Ene';
    if (iso === '2027-01-09') return idioma === 'en' ? 'Jan 9' : '9 Ene';
    return idioma === 'en' ? 'Jan 10' : '10 Ene';
  }

  private obtenerEtiquetaTrayecto(tipo: TripType, idioma: 'en' | 'es'): string {
    const idaTxt = this.formatearFechaCorta(this.reservaForm?.get('fechaIda')?.value || '2027-01-08', idioma);
    const regresoTxt = this.formatearFechaCorta(this.reservaForm?.get('fechaRegreso')?.value || '2027-01-10', idioma);
    if (tipo === 'redondo') {
      return idioma === 'en' ? `Round Trip (${idaTxt} / ${regresoTxt})` : `Viaje Redondo (${idaTxt} / ${regresoTxt})`;
    }
    if (tipo === 'ida') {
      return idioma === 'en' ? `One-Way Outbound (${idaTxt})` : `Sencillo Ida (${idaTxt})`;
    }
    return idioma === 'en' ? `One-Way Return (${regresoTxt})` : `Sencillo Regreso (${regresoTxt})`;
  }

  async onSubmit(): Promise<void> {
    this.errorMessage = '';

    if (this.reservaForm.invalid) {
      this.reservaForm.markAllAsTouched();
      this.errorMessage =
        this.lang === 'en'
          ? 'Please complete all required fields before proceeding to payment.'
          : 'Por favor completa todos los campos obligatorios antes de continuar al pago.';
      return;
    }

    const formVal = this.reservaForm.value;
    const quote = this.cotizacionActual;
    const telefonoCompleto = `${formVal.codigoPais} ${String(formVal.telefono).trim()}`;
    const nombreCompleto = `${String(formVal.nombre).trim()} ${String(formVal.apellido).trim()}`;

    this.loading = true;
    this.pagoIniciado = true;
    this.cdr.detectChanges();

    try {
      const dataParaGuardar = {
        evento: this.eventoSlug,
        nombre: String(formVal.nombre).trim(),
        apellido: String(formVal.apellido).trim(),
        correo_cliente: String(formVal.correo).trim(),
        telefono: telefonoCompleto,
        tipo_viaje: formVal.tipoViaje,
        vehiculo: formVal.vehiculo,
        pasajeros: Number(formVal.pasajeros),
        fecha_ida: this.incluyeIda ? formVal.fechaIda : null,
        hora_ida: this.incluyeIda ? formVal.horaIda : null,
        origen_ida: this.incluyeIda ? this.origenIda : null,
        destino_ida: this.incluyeIda ? this.destinoIda : null,
        fecha_regreso: this.incluyeRegreso ? formVal.fechaRegreso : null,
        hora_regreso: this.incluyeRegreso ? formVal.horaRegreso : null,
        origen_regreso: this.incluyeRegreso ? this.origenRegreso : null,
        destino_regreso: this.incluyeRegreso ? formVal.destinoRegreso : null,
        aerolinea: this.incluyeRegreso && this.regresoEsAeropuerto ? (formVal.aerolinea || null) : null,
        numero_vuelo: this.incluyeRegreso && this.regresoEsAeropuerto ? (formVal.numeroVuelo || null) : null,
        notas: formVal.notas ? String(formVal.notas).trim() : null,
        subtotal: quote.subtotal,
        iva: quote.iva,
        cotizacion: quote.total,
        estatus: 'COTIZADO',
        idioma: this.lang
      };

      const { data, error } = await supabase
        .from('reserva_boda_md')
        .insert([dataParaGuardar])
        .select('id')
        .single();

      if (error || !data?.id) {
        throw new Error(error?.message || 'No se pudo registrar la reservación.');
      }

      this.reservaGeneradaId = data.id;
      await this.procederAlPago(nombreCompleto, dataParaGuardar.correo_cliente, quote.total);
    } catch (err: any) {
      console.error('Error al crear reserva Maria & Donal:', err);
      this.errorMessage =
        this.lang === 'en'
          ? 'Could not initiate your booking. Please verify your connection or contact us on WhatsApp.'
          : 'No pudimos iniciar tu reserva. Verifica tu conexión o contáctanos por WhatsApp.';
      this.loading = false;
      this.pagoIniciado = false;
      this.cdr.detectChanges();
    }
  }

  private async procederAlPago(nombre: string, email: string, totalMxn: number): Promise<void> {
    const tipoBanco =
      this.tipoViajeActual === 'redondo'
        ? 'Round Trip'
        : this.tipoViajeActual === 'ida'
          ? 'One Way Outbound'
          : 'One Way Return';
    const tipoLabelLocal = this.obtenerEtiquetaTrayecto(this.tipoViajeActual, this.lang);
    const vehiculo = this.vehiculoActual;
    const pax = this.reservaForm.get('pasajeros')?.value;

    // Openpay solo permite caracteres alfanuméricos, espacios y guiones en description (sin paréntesis)
    const descripcionBanco = `Wedding Shuttle MD - ${vehiculo} - ${tipoBanco}`;
    const descripcionCorreo = `Maria & Donal Private Shuttle - ${vehiculo} (${pax} pax) · ${tipoLabelLocal}`;

    // Openpay Producción exige una URL pública https:// (rechaza http://localhost con 400)
    const isHttpsPublic =
      window.location.protocol === 'https:' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';
    const baseReturnUrl = isHttpsPublic
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://lab.vancity.mx/reserva-boda';
    const urlRetorno = `${baseReturnUrl}?reserva_id=${encodeURIComponent(this.reservaGeneradaId || '')}`;

    const datosCorreo = {
      nombre,
      email_destino: email,
      cotizacion: totalMxn.toFixed(2),
      tipo_servicio: descripcionCorreo
    };

    localStorage.setItem('reserva_boda_md_vancity', JSON.stringify(datosCorreo));
    localStorage.setItem('reserva_boda_md_return_url', this.returnUrl);
    if (this.reservaGeneradaId) {
      localStorage.setItem('reserva_boda_md_id', this.reservaGeneradaId);
    }
    localStorage.setItem('idioma_vancity', this.lang);

    const datosPago = {
      monto: Number(totalMxn.toFixed(2)),
      nombre,
      email,
      descripcion: descripcionBanco,
      redirectUrl: urlRetorno,
      reserva_id: this.reservaGeneradaId
    };

    const { data, error } = await supabase.functions.invoke('openpay-checkout', {
      body: datosPago
    });

    if (error || !data?.checkoutLink) {
      let detalle = data?.error || error?.message || 'Error al conectar con Openpay';
      if (error && (error as any).context) {
        try {
          const errBody = await (error as any).context.json();
          if (errBody?.error) detalle = errBody.error;
        } catch {}
      }
      console.error('Detalle Openpay checkout:', detalle, datosPago);
      throw new Error(detalle);
    }

    window.location.href = data.checkoutLink;
  }

  private verificarPagoOpenpay(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;

    let rawSearch = window.location.search;
    if (rawSearch.indexOf('?') !== -1) {
      const firstQ = rawSearch.indexOf('?');
      rawSearch =
        rawSearch.substring(0, firstQ + 1) +
        rawSearch.substring(firstQ + 1).replace(/\?/g, '&');
    }

    const urlParams = new URLSearchParams(rawSearch);
    const openpayId = urlParams.get('id');
    const urlReservaId = urlParams.get('reserva_id');
    const localReservaId = localStorage.getItem('reserva_boda_md_id');
    const reservaIdRecuperada = urlReservaId || localReservaId;

    if (!openpayId) return;

    supabase.functions
      .invoke('openpay-checkout', {
        body: { action: 'verify', transaction_id: openpayId }
      })
      .then(async ({ data, error }) => {
        if (error || !data || data.status !== 'completed') {
          this.errorMessage =
            this.lang === 'en'
              ? 'Your payment could not be processed or was declined by the bank.'
              : 'El pago no pudo ser procesado o el banco declinó la autorización.';
          this.limpiarUrlRetorno();
          this.cdr.detectChanges();
          return;
        }

        const targetReservaId = reservaIdRecuperada || data.order_id;
        if (targetReservaId) {
          await supabase
            .from('reserva_boda_md')
            .update({ estatus: 'PAGADO', openpay_id: openpayId })
            .eq('id', targetReservaId);
        }

        const datosGuardados = localStorage.getItem('reserva_boda_md_vancity');
        const idiomaGuardado = (localStorage.getItem('idioma_vancity') as 'en' | 'es') || this.lang;

        if (datosGuardados) {
          const datosCorreo = JSON.parse(datosGuardados);
          const templatePagoParams = {
            titulo_mensaje: idiomaGuardado === 'en' ? 'Payment Confirmed' : 'Pago Confirmado',
            mensaje_principal:
              idiomaGuardado === 'en'
                ? 'Thank you! Your private vehicle is reserved. Vancity will share your unit and host details prior to your trip.'
                : '¡Gracias! Tu unidad privada está reservada. Vancity te compartirá los datos de tu unidad y anfitrión previo al servicio.',
            nombre: datosCorreo.nombre,
            email_destino: datosCorreo.email_destino,
            folio: openpayId,
            tipo_servicio: datosCorreo.tipo_servicio,
            monto: datosCorreo.cotizacion
          };

          emailjs
            .send('service_gepyy7k', 'template_giiio1o', templatePagoParams, '8BD-wbQdkJaPiLyLx')
            .catch(() => {});

          localStorage.removeItem('reserva_boda_md_vancity');
          localStorage.removeItem('reserva_boda_md_id');
        }

        this.showSuccessModal = true;
        this.cdr.detectChanges();
      });
  }

  private limpiarUrlRetorno(): void {
    const cleanParams = new URLSearchParams({
      evento: this.eventoSlug,
      lang: this.lang,
      returnUrl: this.returnUrl
    });
    window.history.replaceState(
      {},
      document.title,
      `${window.location.pathname}?${cleanParams.toString()}`
    );
  }

  closeSuccessModal(): void {
    this.showSuccessModal = false;
    localStorage.removeItem('reserva_boda_md_vancity');
    localStorage.removeItem('reserva_boda_md_id');
    this.limpiarUrlRetorno();
  }
}
