import { recordService } from './recordsService'
import { documentsService } from './documentsService'
import { displayError } from '../utils/errors'

const records = recordService('cars', 'created_at')

export const carsService = {
  ...records,
  async remove(id) {
    await documentsService.removeCarFiles(id)
    try {
      await records.remove(id)
    } catch (error) {
      if (error.code === '23514') throw displayError('L’automobile ha ancora file associati. Riprova a eliminarla.')
      throw error
    }
  },
}
