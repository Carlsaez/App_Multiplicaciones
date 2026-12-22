import type { IncomingMessage, ServerResponse } from 'node:http'
import { BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { handleFamily, initialState, type FamilyState } from '../server/family.js'

const path = 'family/v1.json'

export default async function family(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json')
  const send = (status: number, body: unknown = {}) => {
    res.statusCode = status
    res.end(JSON.stringify(body))
  }
  if (req.method !== 'POST') return send(405)
  if (
    req.headers['content-type']?.split(';')[0] !== 'application/json' ||
    (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
  )
    return send(403)
  const seed = process.env.FAMILY_PIN_HASH?.trim()
  if (!seed || !/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(seed)) return send(503)
  const input = req.body
  if (!input || typeof input !== 'object' || Array.isArray(input)) return send(400)

  try {
    for (let retry = 0; retry < 5; retry++) {
      const file = await get(path, { access: 'private', useCache: false })
      if (file && file.statusCode !== 200) return send(503)
      const state: FamilyState = file ? ((await new Response(file.stream).json()) as FamilyState) : initialState(seed)
      const reply = handleFamily(state, input as Record<string, unknown>)
      if (reply.write) {
        try {
          await put(path, JSON.stringify(state), {
            access: 'private',
            addRandomSuffix: false,
            contentType: 'application/json',
            ...(file ? { ifMatch: file.blob.etag } : { allowOverwrite: false }),
          })
        } catch (error) {
          if (error instanceof BlobPreconditionFailedError || (!file && retry === 0)) continue
          throw error
        }
      }
      return send(reply.status, reply.body)
    }
  } catch (error) {
    console.error('Family storage unavailable', error instanceof Error ? error.name : 'unknown')
  }
  return send(503)
}
