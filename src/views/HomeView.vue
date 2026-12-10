<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ref, shallowRef } from 'vue'
import type { parseRosterCsv } from '../../server/rosterCsv'

type Roster = ReturnType<typeof parseRosterCsv>

const selectedFile = shallowRef<File | null>(null)
const roster = shallowRef<Roster | null>(null)
const pending = ref(false)
const saved = ref(false)
const message = ref('')
const errorMessage = ref('')

function selectFile(event: Event)
{
  const input = event.target as HTMLInputElement
  selectedFile.value = input.files?.[0] ?? null
  roster.value = null
  saved.value = false
  message.value = ''
  errorMessage.value = ''
}

async function submitRoster(isPreview: boolean)
{
  const file = selectedFile.value

  if (!file || pending.value || (!isPreview && (!roster.value || saved.value)))
  {
    return
  }

  pending.value = true
  message.value = ''
  errorMessage.value = ''

  try
  {
    const endpoint = isPreview ? '/api/rosters/preview' : '/api/rosters'
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: file,
    })

    if (!response.ok)
    {
      const result: { message?: string } = await response.json()
      errorMessage.value = result.message ?? 'No se pudo procesar la nómina.'
      return
    }

    if (isPreview)
    {
      roster.value = await response.json() as Roster
      return
    }

    const result: { message: string } = await response.json()
    saved.value = true
    message.value = result.message
  }
  catch
  {
    errorMessage.value = 'No se pudo obtener una respuesta del servidor.'
  }
  finally
  {
    pending.value = false
  }
}
</script>

<template>
  <main class="roster-import">
    <h1>Importar nómina</h1>

    <RouterLink to="/rosters">Ver nóminas guardadas</RouterLink>
    <RouterLink to="/attendance">Pasar asistencia</RouterLink>

    <form class="file-form" @submit.prevent="submitRoster(true)">
      <label for="roster-file">Archivo CSV</label>
      <input
        id="roster-file"
        type="file"
        accept=".csv,text/csv"
        :disabled="pending"
        @change="selectFile"
      />

      <button type="submit" :disabled="!selectedFile || pending || !!roster">
        Revisar nómina
      </button>
    </form>

    <p v-if="pending" role="status">Procesando archivo…</p>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <p v-if="message" role="status">{{ message }}</p>

    <section v-if="roster" aria-labelledby="roster-title">
      <h2 id="roster-title">{{ roster.course }} · {{ roster.year }}</h2>
      <p v-if="roster.specialty">Especialidad: {{ roster.specialty }}</p>
      <p v-if="roster.headTeacher">Jefatura: {{ roster.headTeacher }}</p>
      <p>{{ roster.students.length }} estudiantes</p>

      <div class="table-scroll">
        <table aria-label="Estudiantes de la nómina">
          <thead>
            <tr>
              <th scope="col">N.º</th>
              <th v-if="roster.hasRun" scope="col">RUN</th>
              <th scope="col">Apellido paterno</th>
              <th scope="col">Apellido materno</th>
              <th scope="col">Nombres</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in roster.students" :key="student.listNumber">
              <td>{{ student.listNumber }}</td>
              <td v-if="roster.hasRun">{{ student.run }}</td>
              <td>{{ student.paternalSurname }}</td>
              <td>{{ student.maternalSurname }}</td>
              <td>{{ student.givenNames }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <button type="button" :disabled="pending || saved" @click="submitRoster(false)">
        Guardar nómina
      </button>
    </section>
  </main>
</template>

<style scoped>
.roster-import {
  display: grid;
  gap: 1rem;
  max-width: 60rem;
  margin: 2rem auto;
}

.file-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.table-scroll {
  overflow: auto;
  max-height: 25rem;
  margin: 1rem 0;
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

button {
  padding: 0.4rem 0.8rem;
  font: inherit;
}
</style>