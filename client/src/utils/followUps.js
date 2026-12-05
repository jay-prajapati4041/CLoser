// Follow-up dates are date-only values; compare them as local calendar days.


// return overdue , today , upcoming based on set a date when it added or updated 

export function getFollowUpCategory(lead, now = new Date()) { 



  //  if date is not set and laed is won or lost then return  a null 
  if (
    !lead?.nextFollowUpDate ||
    lead.status === 'Won' ||
    lead.status === 'Lost'
  ) {
    return null
  }

  // check the enter the date is valid or not 
  const dateParts = String(lead.nextFollowUpDate).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!dateParts) return null


  //  yearText   having the year , monthText  months having a number of months like 1 to 12 , dayText  value from 1 to 30   
  const [, yearText, monthText, dayText] = dateParts
  const year = Number(yearText)
  const month = Number(monthText) - 1   // because of js strat with 0 not 1 so 
  const day = Number(dayText)
  const followUpDate = new Date(year, month, day)    //Here, JavaScript checks whether the date created matches the original year, month, and day.
  if (
    followUpDate.getFullYear() !== year ||
    followUpDate.getMonth() !== month ||
    followUpDate.getDate() !== day
  ) {
    return null
  }
  followUpDate.setHours(0, 0, 0, 0)
         
  const today = new Date(now)   // get the current day date 
  today.setHours(0, 0, 0, 0)

  // setHours(0, 0, 0, 0) ensures that only calendar dates are compared, not hours or minutes.

  if (followUpDate < today) return 'overdue'
  if (followUpDate.getTime() === today.getTime()) return 'today'
  return 'upcoming'
}
