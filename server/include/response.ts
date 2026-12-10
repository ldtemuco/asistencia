export const jsonHeaders = 
{
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
}

function jsonResponse(data: unknown, status: number = 200): Response
{
  return Response.json(data, { status, headers: jsonHeaders });
}

export function rosterInfo(info: readonly unknown[],): Response
{
  const rInfo =
  {
      ...info,     
  };
  return Response.json(rInfo, { headers: jsonHeaders });
}

export function courseRoster(roster: { students: string }): Response
{
  const rCourseRoster =
  {
      ...roster,
      students: JSON.parse(roster.students),
  };    
    
  return Response.json(rCourseRoster, { headers: jsonHeaders },);
}

export function attendanceRoster(savedCourse: object, date: string, blocks: readonly unknown[], blockNumber: number,  students: readonly unknown[],): Response
{
  const attendanceRoster =
  {
      ...savedCourse,
      date,
      blocks,
      blockNumber,
      students,
  };

  return Response.json(attendanceRoster, { headers: jsonHeaders });
}


export function attendanceMarksSaveNotification(marksCount: number): Response
{
  return jsonResponse(`Se guardaron ${marksCount} marcas de asistencia.`, 200)
}



//==================================================================================================
// ERROR RESPONSES
// ==================================================================================================

// readRosters.ts

export function readRosterError(): Response
{
  return jsonResponse('No se pudieron consultar las nóminas guardadas.', 500);
}

export function readRosterYearError(): Response
{
  return jsonResponse('Indica un año válido para consultar la nómina.', 400);
}

export function readRosterCourseError(): Response
{
  return jsonResponse('Indica un curso válido para consultar la nómina.', 400);
}

export function readRosterCourseYearError(): Response
{  
  return jsonResponse('No hay una nómina guardada que coincida con el curso y año seleccionados.', 404);
}

// attendanceRoster.ts

export function attendanceRosterError(): Response
{
  return jsonResponse("No se pudo consultar la nómina de asistencia.", 500);
}

export function attendanceRosterBlockNumberError(): Response
{
  return jsonResponse("El número de bloque debe ser un entero positivo.", 400);
}

export function attendanceRosterBlockYearError(): Response
{
  return jsonResponse('El bloque no existe para el año seleccionado.', 404);
}

export function attendanceRosterCourseError(): Response
{  
  return jsonResponse('El curso es inválido usa solo letras y números.', 404);
}

export function attendanceRosterCourseYearError(): Response
{  
  return jsonResponse('El curso no existe para el año seleccionado.', 404);
}

export function attendanceRosterDateError(): Response
{  
  return jsonResponse('La fecha no es válida, usa el formato AAAA-MM-DD.', 400);
}

export function attendanceRosterYearError(): Response
{
  return jsonResponse('El año no es válido, usa el formato AAAA.', 400);
}

// saveAttendanceMarks.ts


export function attendanceMarksBlockNumberError(): Response
{
  return jsonResponse("El número de bloque debe ser un entero positivo.", 400);
}

export function attendanceMarksBlockYearError(): Response
{
  return jsonResponse('El bloque no existe para el año seleccionado.', 404);
}

export function attendanceMarksContentTypeError(): Response
{
  return jsonResponse('Envía las marcas en formato JSON.', 415);
}

export function attendanceMarksJSONBodyError(): Response
{
  return jsonResponse('El cuerpo de la solicitud debe ser un objeto JSON.', 400);
}

export function attendanceMarksCourseError(): Response
{  
  return jsonResponse('El curso es inválido usa solo letras y números.', 404);
}

export function attendanceMarksCourseBlockYearError(): Response
{  
  return jsonResponse('El curso o el bloque no existe para el año seleccionado.', 404);
}

export function attendanceMarksDateError(): Response
{  
  return jsonResponse('La fecha no es válida, usa el formato AAAA-MM-DD.', 400);
}

export function attendanceMarksYearError(): Response
{
  return jsonResponse('El año no es válido, usa el formato AAAA.', 400);
}

export function attendanceMarksInvalidMarksError(): Response
{
  return jsonResponse('Envía al menos una matrícula con una marca de presente o ausente.', 400);
}

export function attendanceMarksDuplicateEnrollmentsError(): Response
{
  return jsonResponse('Hay matrículas repetidas en el mismo envío.', 400);
}

export function attendanceMarksExpiredEnrollmentsError(): Response
{
  return jsonResponse('Una o más matrículas no están vigentes en el curso y la fecha seleccionados.', 422);
}

export function attendanceMarksSaveError(): Response
{
  return jsonResponse('No se pudieron guardar las marcas de asistencia.', 500);
}