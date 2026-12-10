<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import type { parseRosterCsv } from '../../server/rosterCsv'

type Roster = Omit<ReturnType<typeof parseRosterCsv>, 'hasRun'>
type RosterSummary = Pick<Roster, 'year' | 'course' | 'specialty'> & {
  studentCount: number
}

const summaries = shallowRef<RosterSummary[]>([])
const roster = shallowRef<Roster | null>(null)
const selectedYear = ref<number | null>(null)
const selectedCourse = ref('')
const loadingList = ref(true)
const loadingRoster = ref(false)
const errorMessage = ref('')

const years = computed(() => [...new Set(summaries.value.map(summary => summary.year))])
const courses = computed(() =>
  summaries.value.filter(summary => summary.year === selectedYear.value),
)
const hasRun = computed(() => roster.value?.students.some(student => student.run) ?? false)

async function fetchData<T>(url: string): Promise<T>
{
  const response = await fetch(url)

  if (!response.ok)
  {
    const result = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(result?.message ?? 'No se pudo completar la consulta.')
  }

  return await response.json() as T
}

async function loadSummaries()
{
  try
  {
    summaries.value = await fetchData<RosterSummary[]>('/api/rosters')
  }
  catch (error)
  {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudieron cargar las nóminas.'
  }
  finally
  {
    loadingList.value = false
  }
}

function clearResult()
{
  roster.value = null
  errorMessage.value = ''
}

function changeYear()
{
  selectedCourse.value = ''
  clearResult()
}

async function loadRoster()
{
  if (selectedYear.value === null || !selectedCourse.value || loadingRoster.value)
  {
    return
  }

  clearResult()
  loadingRoster.value = true

  const query = new URLSearchParams({
    year: String(selectedYear.value),
    course: selectedCourse.value,
  })

  try
  {
    roster.value = await fetchData<Roster>(`/api/rosters?${query}`)
  }
  catch (error)
  {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo cargar la nómina.'
  }
  finally
  {
    loadingRoster.value = false
  }
}

onMounted(loadSummaries)
</script>

<template>
  <main class="rosters">
    <RouterLink to="/">Volver a importar nómina</RouterLink>
    <h1>Nóminas guardadas</h1>

    <p v-if="loadingList" role="status">Cargando cursos…</p>
    <p v-else-if="!summaries.length && !errorMessage">Aún no hay nóminas guardadas.</p>

    <form v-if="summaries.length" class="filters" @submit.prevent="loadRoster">
      <label>
        Año
        <select v-model="selectedYear" :disabled="loadingRoster" @change="changeYear">
          <option :value="null" disabled>Selecciona un año</option>
          <option v-for="year in years" :key="year" :value="year">
            {{ year }}
          </option>
        </select>
      </label>

      <label>
        Curso
        <select
          v-model="selectedCourse"
          :disabled="selectedYear === null || loadingRoster"
          @change="clearResult"
        >
          <option value="" disabled>Selecciona un curso</option>
          <option v-for="item in courses" :key="item.course" :value="item.course">
            {{ item.course }}
          </option>
        </select>
      </label>

      <button type="submit" :disabled="!selectedCourse || loadingRoster">
        Consultar nómina
      </button>
    </form>

    <p v-if="loadingRoster" role="status">Cargando nómina…</p>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>

    <section v-if="roster" aria-labelledby="saved-roster-title">
      <h2 id="saved-roster-title">{{ roster.course }} · {{ roster.year }}</h2>
      <p v-if="roster.specialty">Especialidad: {{ roster.specialty }}</p>
      <p v-if="roster.headTeacher">Jefatura: {{ roster.headTeacher }}</p>
      <p>{{ roster.students.length }} estudiantes</p>

      <div class="table-scroll">
        <table aria-label="Estudiantes de la nómina guardada">
          <thead>
            <tr>
              <th scope="col">N.º</th>
              <th v-if="hasRun" scope="col">RUN</th>
              <th scope="col">Apellido paterno</th>
              <th scope="col">Apellido materno</th>
              <th scope="col">Nombres</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in roster.students" :key="student.listNumber">
              <td>{{ student.listNumber }}</td>
              <td v-if="hasRun">{{ student.run ?? '—' }}</td>
              <td>{{ student.paternalSurname }}</td>
              <td>{{ student.maternalSurname }}</td>
              <td>{{ student.givenNames }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>

<style scoped>
.rosters {
  display: grid;
  gap: 1rem;
  max-width: 60rem;
  margin: 2rem auto;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.75rem;
}

.filters label {
  display: grid;
  gap: 0.25rem;
}

select,
button {
  padding: 0.4rem 0.8rem;
  font: inherit;
}

.table-scroll {
  overflow: auto;
  max-height: 25rem;
  margin-top: 1rem;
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
</style>