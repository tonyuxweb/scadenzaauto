import { recordService } from './recordsService'

export const expirationsService = recordService('expirations', 'due_date', true)
