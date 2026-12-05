export function downloadCsvBlob(blob, filename = 'closer-leads.csv') {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}




//  use to for creatingn a download link CSV file donwload 