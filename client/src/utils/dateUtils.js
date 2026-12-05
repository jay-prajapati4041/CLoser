export function formatDate(value, options = { month: 'short', day: 'numeric', timeZone: 'UTC' }) {
  if (!value) return 'No follow-up set'
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value))
}

 // if date does't set then writen a NO follow uo set 

  
//   if date is exits then  return  only months and day of date 

  export function toInputDate(value) {
    return value ? new Date(value).toISOString().slice(0, 10) : ''
  }
// 2026-12-03T13:46:00Z   only first 10 digit 
  //  converts a date into YYYY-MM-DD format  