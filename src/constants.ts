// Shared constants used across the frontend.

// In production (Azure), use relative URL so Nginx proxies to backend
// In development, set VITE_API_URL=http://localhost:8001 or VITE_API_BASE_URL=http://localhost:8001 in .env
import { resolveApiBase } from './api/apiBase'

export const API_BASE_URL = resolveApiBase()

export const LAWS = {
  ABGB: 'Allgemeines Bürgerliches Gesetzbuch',
  PStG: 'Personenstandsgesetz',
  EheG: 'Ehegesetz',
}

export const DISCLAIMER_DE =
  'KI-generierte Information auf Basis österreichischen Rechts. Keine Rechtsberatung.'

export const DISCLAIMER_EN =
  'AI-generated information based on Austrian law. Not legal advice.'

export const EXAMPLE_QUESTIONS = [
  'Welche Voraussetzungen gelten für eine Eheschließung in Österreich?',
  'Wie wird die Vaterschaft nach dem ABGB festgestellt?',
  'Was regelt § 90 ABGB bezüglich der Ehepflichten?',
  'Welche Fristen gelten für die Geburtsanmeldung nach dem PStG?',
  'Unter welchen Bedingungen kann eine Ehe nach dem EheG aufgehoben werden?',
]
