import { defineStore } from 'pinia'
import { api } from '@/services/api'

// Brojac zahteva: odgovor se prima samo ako je za trenutnu prodavnicu i najnoviji zahtev
let latestRequest = 0

export const useCategoryStore = defineStore('categories', {
    state: () => ({
        categories: [],
        currentStore: 'steel'
    }),

    actions: {
        // Vraca true kad su kategorije upisane, false ako je zahtev u medjuvremenu zamenjen
        // novijim (promena prodavnice). Greska se baca dalje; stare kategorije ostaju.
        async fetchCategories(store = 'steel') {
            const request = ++latestRequest
            if (this.currentStore !== store) this.categories = []
            this.currentStore = store
            try {
                const r = await api.get('categories/', { params: { store } })
                if (request !== latestRequest) return false
                this.categories = r.data
                return true
            } catch (e) {
                if (request !== latestRequest) return false
                console.error('Greška kategorije:', e)
                throw e
            }
        },

        countForCategory(id, products) {
            return products.filter(p => p.category === id).length
        }
    }
})
