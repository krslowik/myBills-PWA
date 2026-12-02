const bills = JSON.parse(localStorage.getItem('bills')) || []
const payments = JSON.parse(localStorage.getItem('payments')) || {}

const container = document.getElementById('history')

// Klucze miesięcy, np. ['2026-11', '2026-12'], od najnowszego
const months = Object.keys(payments).sort().reverse()

months.forEach(monthKey => {
	const paidIds = Object.keys(payments[monthKey])
	if (paidIds.length === 0) return

	// '2026-12' → „grudzień 2026”
	const [year, month] = monthKey.split('-')
	const title = new Date(year, month - 1).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })

	const section = document.createElement('section')
	section.className = 'history-month'

	const h2 = document.createElement('h2')
	h2.textContent = title
	section.appendChild(h2)

	const ul = document.createElement('ul')
	ul.className = 'bill-list'

	paidIds.forEach(id => {
		const bill = bills.find(b => String(b.id) === id)

		const li = document.createElement('li')
		li.className = 'bill'

		const info = document.createElement('div')
		info.className = 'bill-info'

		const name = document.createElement('span')
		name.className = 'bill-name'
		name.textContent = bill ? bill.name : '(usunięty rachunek)'

		const date = document.createElement('span')
		date.className = 'bill-date'
		date.textContent = 'Zapłacono: ' + new Date(payments[monthKey][id]).toLocaleDateString('pl-PL')

		info.append(name, date)
		li.appendChild(info)
		ul.appendChild(li)
	})

	section.appendChild(ul)
	container.appendChild(section)
})

document.getElementById('empty').hidden = container.children.length > 0
