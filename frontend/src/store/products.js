import { defineStore } from 'pinia'
import { api } from '@/services/api'

// Brojac zahteva (vidi fetchProducts)
let latestRequest = 0

export const useProductStore = defineStore('products', {
    state: () => ({
        products: [],
        loading: false,
        currentStore: 'steel',
        // Podaci stigli iz prerenderovane strane (build-time); ShopView ih prvi put
        // koristi bez spinnera, a sveze podatke dovlaci tiho posle montiranja.
        prerendered: false,
        // Proizvod sa prerenderovane strane proizvoda (isti oblik kao odgovor API-ja)
        prerenderedProduct: null
    }),

    getters: {
        filteredProducts: (state) => (filters) => {
            let res = state.products.filter(p => p.store === state.currentStore || !p.store)

            if (filters.category) {
                res = res.filter(p => p.category === filters.category)
            }

            if (filters.search) {
                const q = filters.search.toLowerCase()
                res = res.filter(p =>
                    p.name.toLowerCase().includes(q) ||
                    p.description.toLowerCase().includes(q) ||
                    p.category_name.toLowerCase().includes(q)
                )
            }

            if (filters.minPrice) {
                res = res.filter(p => parseFloat(p.current_price) >= filters.minPrice)
            }
            if (filters.maxPrice) {
                res = res.filter(p => parseFloat(p.current_price) <= filters.maxPrice)
            }

            if (filters.showOnlyOnSale) {
                res = res.filter(p => p.on_sale)
            }

            return res
        }
    },

    actions: {
        // silent: osvezavanje bez spinnera (lista se samo zameni kad stignu podaci)
        //
        // Odgovor se prima samo ako je za trenutnu prodavnicu i najnoviji zahtev: spor
        // odgovor gvozdja ne sme da pregazi listu ambalaze. Pri promeni prodavnice lista se
        // odmah prazni. Vraca true kad su proizvodi upisani, false ako je zahtev u
        // medjuvremenu zamenjen novijim. Greska se baca dalje, a postojeci proizvodi ostaju
        // (prerenderovani proizvodi se ne brisu zbog neuspelog tihog osvezavanja).
        async fetchProducts(store = 'steel', { silent = false } = {}) {
            const request = ++latestRequest
            if (this.currentStore !== store) {
                this.products = []
                this.prerendered = false
            }
            this.currentStore = store
            if (!silent) this.loading = true
            try {
                // Bez cache-bustera: server kesira listu i poništava kes pri svakoj izmeni
                // proizvoda, pa je odgovor uvek svez.
                const res = await api.get('products/', {
                    params: { store }
                })
                if (request !== latestRequest) return false
                if (!Array.isArray(res.data)) {
                    throw new Error('Odgovor sa liste proizvoda nije lista')
                }
                this.products = res.data
                return true
            } catch (e) {
                if (request !== latestRequest) return false
                throw e
            } finally {
                // Samo najnoviji zahtev gasi spinner (stariji ne sme, a ni tihi ga ne ostavlja upaljenog)
                if (request === latestRequest) this.loading = false
            }
        }
    }
})
