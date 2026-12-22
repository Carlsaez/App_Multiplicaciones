export function breakdown(a: number, b: number) {
  // Las filas se dividen en dos bloques que se pueden contar por separado.
  const first = a > 5 ? 5 : Math.ceil(a / 2)
  const second = a - first
  const label =
    a % 2 === 0 && first === second
      ? 'Son dos bloques iguales. ¡Haz el doble!'
      : a > 5
        ? 'Cuenta cinco filas y añade las que quedan.'
        : 'Cuenta cada color y junta los dos grupos.'
  return { first, second, left: first * b, right: second * b, label }
}

export function explainChoice(a: number, b: number, choice?: number) {
  if (choice === undefined) return `Tenemos ${a} filas de ${b}. Vamos a contarlas.`
  if (choice === a + b)
    return `${a} + ${b} da ${choice}. Aquí tenemos ${a} filas de ${b}, así que hay que sumar ${b} una vez por fila.`
  for (const [groups, size] of [
    [a, b],
    [b, a],
  ]) {
    if (choice === (groups - 1) * size) return `Con ${choice} te falta un grupo de ${size}. Añade ${size} más.`
    if (choice === (groups + 1) * size) return `En ${choice} hay un grupo de ${size} de más. Quita ${size}.`
  }
  return `${choice} es ${choice < a * b ? 'menor' : 'mayor'} que el total de ${a} filas de ${b}. Vamos a comprobarlo.`
}
