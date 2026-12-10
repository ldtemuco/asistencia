<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

type Status = 'present' | 'absent'
type Course = { year: number; course: string }
type Block = { blockNumber: number; label: string }
type Student = {
  enrollmentId: number
  paternalSurname: string
  maternalSurname: string
  givenNames: string
  status: Status | null
}

type AttendanceRoster = Course & {
  date: string
  blockNumber: number | null
  blocks: Block[]
  students: Student[]
}

const catalog = ref<Course[]>([])
const year = ref<number | null>(null)
const course = ref('')
const date = ref('')
const blockNumber = ref<number | null>(null)
const roster = ref<AttendanceRoster | null>(null)
const selections = ref<Record<number, Status | ''>>({})
const loading = ref(false)
const message = ref('')
const errorMessage = ref('')

const years = computed(() => [...new Set(catalog.value.map(item => item.year))])
const courses = computed(() => catalog.value.filter(item => item.year === year.value))

const changes = computed(() =>
  (roster.value?.students ?? []).flatMap(student =>
  {
    const status = selections.value[student.enrollmentId]

    return status && status !== student.status
      ? [{ enrollmentId: student.enrollmentId, status }]
      : []
  }),
)

async function requestJson<T>(url: string, options?: RequestInit): Promise<T>
{
  const response = await fetch(url, options)
  const result = await response.json().catch(() => null)

  if (!response.ok)
  {
    throw new Error(result?.message ?? 'No se pudo completar la solicitud.')
  }

  return result as T
}

async function runRequest(action: () => Promise<void>)
{
  loading.value = true
  message.value = ''
  errorMessage.value = ''

  try
  {
    await action()
  }
  catch (error)
  {
    errorMessage.value = error instanceof Error ? error.message : 'Ocurrió un error.'
  }
  finally
  {
    loading.value = false
  }
}

function clearRoster()
{
  roster.value = null
  blockNumber.value = null
  selections.value = {}
  message.value = ''
  errorMessage.value = ''
}

function changeYear()
{
  course.value = ''
  clearRoster()
}

function applyRoster(result: AttendanceRoster)
{
  roster.value = result
  selections.value = Object.fromEntries(
    result.students.map(student => [student.enrollmentId, student.status ?? '']),
  )
}

async function loadRoster(selectedBlock: number | null)
{
  if (loading.value || year.value === null || !course.value || !date.value)
  {
    return
  }

  const query = new URLSearchParams({
    year: String(year.value),
    course: course.value,
    date: date.value,
  })

  if (selectedBlock !== null)
  {
    query.set('blockNumber', String(selectedBlock))
  }

  await runRequest(async () =>
  {
    const result = await requestJson<AttendanceRoster>(`/api/attendance/roster?${query}`)
    applyRoster(result)
    blockNumber.value = result.blockNumber
  })
}

async function saveMarks()
{
  const current = roster.value
  const marks = changes.value

  if (loading.value || !current || current.blockNumber === null || !marks.length)
  {
    return
  }

  await runRequest(async () =>
  {
    const result = await requestJson<{ message: string }>('/api/attendance/marks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year: current.year,
        course: current.course,
        date: current.date,
        blockNumber: current.blockNumber,
        marks,
      }),
    })

    for (const student of current.students)
    {
      student.status = selections.value[student.enrollmentId] || null
    }

    message.value = result.message
  })
}

onMounted(async () =>
{
  await runRequest(async () =>
  {
    catalog.value = await requestJson<Course[]>('/api/attendance/roster')
  })
})
</script>

<template>
  <main class="attendance">
    <RouterLink to="/">Volver al inicio</RouterLink>
    <h1>Pasar asistencia</h1>

    <form @submit.prevent="loadRoster(null)">
      <fieldset :disabled="loading || changes.length > 0">
        <legend>Curso y fecha</legend>

        <label>
          Año
          <select v-model="year" @change="changeYear">
            <option :value="null" disabled>Selecciona un año</option>
            <option v-for="item in years" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>

        <label>
          Curso
          <select v-model="course" :disabled="year === null" @change="clearRoster">
            <option value="" disabled>Selecciona un curso</option>
            <option v-for="item in courses" :key="item.course" :value="item.course">
              {{ item.course }}
            </option>
          </select>
        </label>

        <label>
          Fecha
          <input v-model="date" type="date" required @change="clearRoster" />
        </label>

        <button :disabled="!course || !date">Cargar bloques</button>
      </fieldset>
    </form>

    <p v-if="loading" role="status">Procesando solicitud…</p>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <p v-if="message" role="status">{{ message }}</p>

    <section v-if="roster">
      <p v-if="!roster.blocks.length">No hay bloques configurados para este año.</p>

      <form v-else @submit.prevent="loadRoster(blockNumber)">
        <fieldset :disabled="loading || changes.length > 0">
          <legend>Bloque</legend>
          <label>
            Bloque de clases
            <select v-model="blockNumber">
              <option :value="null" disabled>Selecciona un bloque</option>
              <option
                v-for="block in roster.blocks"
                :key="block.blockNumber"
                :value="block.blockNumber"
              >
                {{ block.label }}
              </option>
            </select>
          </label>
          <button :disabled="blockNumber === null">Consultar bloque</button>
        </fieldset>
      </form>

      <template v-if="roster.blockNumber !== null">
        <h2>{{ roster.course }} · {{ roster.date }} · Bloque {{ roster.blockNumber }}</h2>
        <p v-if="!roster.students.length">No hay matrículas vigentes para esta fecha.</p>

        <div v-else class="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Estudiante</th>
                <th scope="col">Asistencia</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="student in roster.students" :key="student.enrollmentId">
                <th scope="row" :id="`student-${student.enrollmentId}`">
                  {{ student.paternalSurname }} {{ student.maternalSurname }} {{ student.givenNames }}
                </th>
                <td>
                  <select
                    v-model="selections[student.enrollmentId]"
                    :aria-labelledby="`student-${student.enrollmentId}`"
                    :disabled="loading"
                  >
                    <option value="" :disabled="student.status !== null">Pendiente</option>
                    <option value="present">Presente</option>
                    <option value="absent">Ausente</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="roster.students.length" class="actions">
          <button type="button" :disabled="loading || !changes.length" @click="saveMarks">
            Guardar asistencia
          </button>
          <button type="button" :disabled="loading || !changes.length" @click="applyRoster(roster)">
            Descartar cambios
          </button>
        </div>
      </template>
    </section>
  </main>
</template>

<style scoped>
.attendance {
  display: grid;
  gap: 1rem;
  max-width: 60rem;
  margin: 2rem auto;
}

fieldset,
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
}

.table-scroll {
  overflow: auto;
  max-height: 25rem;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th,
td {
  padding: 0.5rem;
  border-bottom: 1px solid var(--color-border);
}

button,
select,
input {
  font: inherit;
}
</style>