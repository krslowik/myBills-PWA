let bills = JSON.parse(localStorage.getItem('bills')) || []
let payments = JSON.parse(localStorage.getItem('payments')) || {}

const now = new Date()
const monthKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')

if (!payments[monthKey]) payments[monthKey] = {}

function save() {
	localStorage.setItem('bills', JSON.stringify(bills))
	localStorage.setItem('payments', JSON.stringify(payments))
}

const list = document.getElementById('bill-list')
const empty = document.getElementById('empty')

document.getElementById('month').textContent = now.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })

function render() {
	list.innerHTML = ''
	empty.hidden = bills.length > 0

	bills.forEach(bill => {
		const paidDate = payments[monthKey][bill.id]

		const li = document.createElement('li')
		li.className = paidDate ? 'bill paid' : 'bill'

		const checkbox = document.createElement('input')
		checkbox.type = 'checkbox'
		checkbox.id = 'bill-' + bill.id
		checkbox.checked = Boolean(paidDate)
		checkbox.addEventListener('change', () => togglePaid(bill.id))

		const info = document.createElement('label')
		info.className = 'bill-info'
		info.htmlFor = checkbox.id

		const name = document.createElement('span')
		name.className = 'bill-name'
		name.textContent = bill.name
		info.appendChild(name)

		if (paidDate) {
			const date = document.createElement('span')
			date.className = 'bill-date'
			date.textContent = 'Zapłacono: ' + new Date(paidDate).toLocaleDateString('pl-PL')
			info.appendChild(date)
		}

		const del = document.createElement('button')
		del.className = 'delete-btn'
		del.textContent = 'Usuń'
		del.addEventListener('click', () => deleteBill(bill.id))

		li.append(checkbox, info, del)
		list.appendChild(li)
	})
}

document.getElementById('add-form').addEventListener('submit', event => {
	event.preventDefault()
	const input = document.getElementById('bill-name')
	const name = input.value.trim()
	if (!name) return

	bills.push({ id: Date.now(), name: name })
	save()
	render()
	input.value = ''
})

function togglePaid(id) {
	if (payments[monthKey][id]) {
		delete payments[monthKey][id]
	} else {
		payments[monthKey][id] = new Date().toISOString()
	}
	save()
	render()
}

function deleteBill(id) {
	const bill = bills.find(b => b.id === id)
	if (!confirm('Usunąć rachunek "' + bill.name + '"?')) return

	bills = bills.filter(b => b.id !== id)
	delete payments[monthKey][id]
	save()
	render()
}

render()
async function loadSuggestions() {
	try {
		const res = await fetch('data/suggestions.json')
		const names = await res.json()

		const datalist = document.getElementById('suggestions')
		datalist.innerHTML = ''
		names.forEach(name => {
			const option = document.createElement('option')
			option.value = name
			datalist.appendChild(option)
		})
	} catch (err) {
		console.error('Nie udało się wczytać podpowiedzi', err)
	}
}

loadSuggestions()

function showNetworkStatus() {
	const online = navigator.onLine
	const badge = document.getElementById('net-status')

	badge.textContent = online ? 'online' : 'offline'
	badge.className = online ? 'net-status' : 'net-status offline'
}

window.addEventListener('online', () => {
	showNetworkStatus()
	loadSuggestions()
})
window.addEventListener('offline', showNetworkStatus)

showNetworkStatus()

const params = new URLSearchParams(location.search)
const startInfo = document.getElementById('start-info')

if (params.get('source') === 'pwa') {
	startInfo.textContent = 'Uruchomiono z ikony aplikacji'
	startInfo.hidden = false
} else if (params.get('source') === 'skrot') {
	startInfo.textContent = 'Uruchomiono ze skrótu'
	startInfo.hidden = false
}

if (params.get('akcja') === 'dodaj') {
	document.getElementById('bill-name').focus()
}

const installBtn = document.getElementById('install-btn')
let deferredPrompt = null

window.addEventListener('beforeinstallprompt', event => {
	event.preventDefault()
	deferredPrompt = event
	installBtn.hidden = false
})

installBtn.addEventListener('click', async () => {
	if (!deferredPrompt) return
	deferredPrompt.prompt()
	const { outcome } = await deferredPrompt.userChoice
	console.log('Decyzja użytkownika:', outcome)
	deferredPrompt = null
	installBtn.hidden = true
})

window.addEventListener('appinstalled', () => {
	installBtn.hidden = true
	console.log('Aplikacja została zainstalowana')
})

let refreshing = false

if ('serviceWorker' in navigator) {
	window.addEventListener('load', async () => {
		try {
			const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' })
			console.log('Service Worker zarejestrowany, scope:', reg.scope)

			if (reg.waiting) showUpdateBanner(reg.waiting)

			reg.addEventListener('updatefound', () => {
				const newWorker = reg.installing
				newWorker.addEventListener('statechange', () => {
					if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
						showUpdateBanner(newWorker)
					}
				})
			})
		} catch (err) {
			console.error('Błąd rejestracji Service Workera', err)
		}
	})

	navigator.serviceWorker.addEventListener('controllerchange', () => {
		if (refreshing) window.location.reload()
	})
}

function showUpdateBanner(worker) {
	document.getElementById('update-banner').hidden = false

	document.getElementById('update-btn').onclick = () => {
		refreshing = true
		worker.postMessage('SKIP_WAITING')
	}
}
