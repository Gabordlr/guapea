import { ApiError, apiFetch } from '../api/http'
import type {
  Asistente,
  Clase,
  Genero,
  MetodoPago,
  MetodoPagoVenta,
  MetricasSesion,
  ProductCategoria,
  Producto,
  Promo,
  Venta,
} from '../types'
import { getRememberedNames, rememberName } from './remembered'

export { getRememberedNames, rememberName }

export function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function isClassActive(c: Pick<Clase, 'activo'>): boolean {
  return c.activo !== false
}

function normalizeClase(c: Clase): Clase {
  return { ...c, activo: isClassActive(c) }
}

export async function listClasses(): Promise<Clase[]> {
  const rows = await apiFetch<Clase[]>('/classes')
  return rows.map(normalizeClase)
}

export async function getClass(id: string): Promise<Clase | undefined> {
  try {
    const row = await apiFetch<Clase>(`/classes/${id}`)
    return normalizeClase(row)
  } catch {
    return undefined
  }
}

export async function saveClass(
  input: Omit<Clase, 'id' | 'activo'> & { id?: string },
): Promise<Clase> {
  if (input.id) {
    return apiFetch<Clase>(`/classes/${input.id}`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify({
        nombre: input.nombre,
        descripcion: input.descripcion,
        diaDeLaSemana: input.diaDeLaSemana,
        horaInicio: input.horaInicio,
        duracionMinutos: input.duracionMinutos,
        precio: input.precio,
      }),
    })
  }
  return apiFetch<Clase>('/classes', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({
      nombre: input.nombre,
      descripcion: input.descripcion,
      diaDeLaSemana: input.diaDeLaSemana,
      horaInicio: input.horaInicio,
      duracionMinutos: input.duracionMinutos,
      precio: input.precio,
    }),
  })
}

export async function deleteClass(id: string): Promise<void> {
  await apiFetch(`/classes/${id}`, { method: 'DELETE', auth: true })
}

export async function setClassActive(
  clase: Clase,
  activo: boolean,
): Promise<Clase> {
  const body = {
    nombre: clase.nombre,
    descripcion: clase.descripcion,
    diaDeLaSemana: clase.diaDeLaSemana,
    horaInicio: clase.horaInicio,
    duracionMinutos: clase.duracionMinutos,
    precio: clase.precio,
    activo,
  }

  try {
    const row = await apiFetch<Clase>(`/classes/${clase.id}/activo`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ activo }),
    })
    return normalizeClase(row)
  } catch (err) {
    const usePut =
      err instanceof ApiError && (err.status === 404 || err.status === 405)
    if (!usePut) throw err
    const row = await apiFetch<Clase>(`/classes/${clase.id}`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(body),
    })
    return normalizeClase(row)
  }
}

export async function classesForDate(fecha: string): Promise<Clase[]> {
  const rows = await apiFetch<Clase[]>(`/classes/for-date/${fecha}`)
  return rows.map(normalizeClase)
}

export async function getAttendance(
  fecha: string,
  claseId: string,
): Promise<Asistente[]> {
  const data = await apiFetch<{ attendees: Asistente[] }>(
    `/sessions/${fecha}/${claseId}/attendance`,
  )
  return data.attendees
}

export async function addAttendee(
  fecha: string,
  claseId: string,
  data: { nombre: string; emoji: string; genero: Genero },
): Promise<Asistente> {
  const attendee = await apiFetch<Asistente>(
    `/sessions/${fecha}/${claseId}/attendance`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
  )
  rememberName({
    nombre: attendee.nombre,
    emoji: attendee.emoji,
    genero: attendee.genero,
  })
  return attendee
}

export async function removeAttendee(
  fecha: string,
  claseId: string,
  attendeeId: string,
): Promise<void> {
  await apiFetch(`/sessions/${fecha}/${claseId}/attendance/${attendeeId}`, {
    method: 'DELETE',
  })
}

export async function setPayment(
  fecha: string,
  claseId: string,
  attendeeId: string,
  pago: MetodoPago | undefined,
): Promise<void> {
  await patchAttendeeCobro(fecha, claseId, attendeeId, { pago })
}

export async function setPromo(
  fecha: string,
  claseId: string,
  attendeeId: string,
  promo: Promo | undefined,
): Promise<void> {
  await patchAttendeeCobro(fecha, claseId, attendeeId, { promo })
}

/** Single PATCH for cobro flush (pago and/or promo). */
export async function patchAttendeeCobro(
  fecha: string,
  claseId: string,
  attendeeId: string,
  patch: { pago?: MetodoPago | null; promo?: Promo | null },
): Promise<void> {
  const body: { pago?: MetodoPago | null; promo?: Promo | null } = {}
  if ('pago' in patch) body.pago = patch.pago ?? null
  if ('promo' in patch) body.promo = patch.promo ?? null
  await apiFetch(`/sessions/${fecha}/${claseId}/attendance/${attendeeId}`, {
    method: 'PATCH',
    auth: true,
    body: JSON.stringify(body),
  })
}

export async function deleteSession(
  fecha: string,
  claseId: string,
): Promise<void> {
  await apiFetch(`/sessions/${fecha}/${claseId}`, {
    method: 'DELETE',
    auth: true,
  })
}

export async function getSessionMetrics(
  fecha: string,
  claseId: string,
): Promise<MetricasSesion> {
  return apiFetch<MetricasSesion>(`/sessions/${fecha}/${claseId}/metrics`, {
    auth: true,
  })
}

export async function listProducts(
  categoria?: ProductCategoria,
): Promise<Producto[]> {
  const q = categoria ? `?categoria=${categoria}` : ''
  return apiFetch<Producto[]>(`/products${q}`, { auth: true })
}

export async function listSales(
  fecha: string,
  categoria?: ProductCategoria,
): Promise<Venta[]> {
  const params = new URLSearchParams({ fecha })
  if (categoria) params.set('categoria', categoria)
  return apiFetch<Venta[]>(`/sales?${params}`, { auth: true })
}

export async function getSessionSales(
  fecha: string,
  claseId: string,
): Promise<Venta[]> {
  const data = await apiFetch<{ sessionId: string; sales: Venta[] }>(
    `/sessions/${fecha}/${claseId}/sales`,
    { auth: true },
  )
  return data.sales
}

export async function createSale(input: {
  productId: string
  nombre: string
  monto: number
  metodoPago: MetodoPagoVenta
  fecha: string
  classId?: string | null
}): Promise<Venta> {
  return apiFetch<Venta>('/sales', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(input),
  })
}

export async function deleteSale(id: string): Promise<void> {
  await apiFetch(`/sales/${id}`, { method: 'DELETE', auth: true })
}
