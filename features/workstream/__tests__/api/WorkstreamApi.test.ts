import { WorkstreamApi } from '../../api/WorkstreamApi'
import type { Workstream } from '../../types'

// Mock data for testing
const mockWorkstream: Omit<Workstream, 'id' | 'createdAt' | 'updatedAt'> = {
  title: 'Test Workstream',
  description: 'Test Description',
  status: 'draft',
  owner: { name: 'Test User', avatar: '', initials: 'TU' },
  collaborators: [],
  steps: [
    {
      id: 'step1',
      title: 'Step 1',
      description: 'First step',
      status: 'pending'
    }
  ],
  tags: ['test'],
  progress: 0
}

describe('WorkstreamApi', () => {
  beforeEach(() => {
    // Clear localStorage mock before each test
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('saveWorkstream', () => {
    it('should save a workstream and return it with generated id and dates', async () => {
      const result = await WorkstreamApi.saveWorkstream(mockWorkstream)

      expect(result).toMatchObject({
        ...mockWorkstream,
        id: expect.stringMatching(/^workstream_\d+$/),
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date)
      })

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'workstreams',
        expect.stringContaining(result.id)
      )
    })
  })

  describe('getWorkstreams', () => {
    it('should return empty array when no workstreams exist', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      const result = await WorkstreamApi.getWorkstreams()

      expect(result).toEqual([])
      expect(localStorage.getItem).toHaveBeenCalledWith('workstreams')
    })

    it('should return workstreams from localStorage', async () => {
      const stored = [mockWorkstream]
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(stored))

      const result = await WorkstreamApi.getWorkstreams()

      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject(mockWorkstream)
    })

    it('should filter workstreams by search query', async () => {
      const stored = [
        { ...mockWorkstream, title: 'Matching Title' },
        { ...mockWorkstream, title: 'Different Title' }
      ]
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(stored))

      const result = await WorkstreamApi.getWorkstreams({ search: 'Matching' })

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Matching Title')
    })

    it('should filter workstreams by status', async () => {
      const stored = [
        { ...mockWorkstream, status: 'draft' as const },
        { ...mockWorkstream, status: 'active' as const }
      ]
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(stored))

      const result = await WorkstreamApi.getWorkstreams({ status: 'active' })

      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('active')
    })
  })

  describe('getWorkstream', () => {
    it('should return specific workstream by id', async () => {
      const stored = [{ ...mockWorkstream, id: 'test-id' }]
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(stored))

      const result = await WorkstreamApi.getWorkstream('test-id')

      expect(result).toMatchObject({ ...mockWorkstream, id: 'test-id' })
    })

    it('should return null for non-existent id', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([]))

      const result = await WorkstreamApi.getWorkstream('non-existent')

      expect(result).toBeNull()
    })
  })

  describe('updateWorkstream', () => {
    it('should update existing workstream', async () => {
      const existingWorkstream = { ...mockWorkstream, id: 'test-id', createdAt: new Date(), updatedAt: new Date() }
      const stored = [existingWorkstream]
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(stored))

      const updates = { title: 'Updated Title', status: 'active' as const }
      const result = await WorkstreamApi.updateWorkstream('test-id', updates)

      expect(result).toMatchObject({
        ...existingWorkstream,
        ...updates,
        updatedAt: expect.any(Date)
      })
      expect(localStorage.setItem).toHaveBeenCalled()
    })

    it('should throw error for non-existent workstream', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([]))

      await expect(
        WorkstreamApi.updateWorkstream('non-existent', { title: 'New Title' })
      ).rejects.toThrow('Workstream with id non-existent not found')
    })
  })

  describe('deleteWorkstream', () => {
    it('should delete existing workstream', async () => {
      const existingWorkstream = { ...mockWorkstream, id: 'test-id' }
      const stored = [existingWorkstream]
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(stored))

      await WorkstreamApi.deleteWorkstream('test-id')

      expect(localStorage.setItem).toHaveBeenCalledWith('workstreams', '[]')
    })

    it('should throw error for non-existent workstream', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([]))

      await expect(
        WorkstreamApi.deleteWorkstream('non-existent')
      ).rejects.toThrow('Workstream with id non-existent not found')
    })
  })
})