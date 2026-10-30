/**
 * R4B-6C6 — strict, in-memory read-only Neon revocation evidence.
 * This does NOT check or store browser cookies and never prints row IDs.
 * It compares actual SQL session-row presence before and after user logout.
 * Natural expiry alone is not counted as revocation.
 */
const ID=/^[A-Za-z0-9:_-]{8,128}$/;
const MAX_ROWS=1000;

export function snapshotNeonSessionRows(rows) {
  if(!Array.isArray(rows) || rows.length>MAX_ROWS) {
    throw new RangeError("Unexpected session-row count");
  }
  const ids=new Set();
  for(const row of rows) {
    if(!row || typeof row!=="object" || typeof row.id!=="string" ||
      !ID.test(row.id) || ids.has(row.id)) {
      throw new RangeError("Unexpected session-row shape");
    }
    ids.add(row.id);
  }
  return ids;
}

export function compareNeonSessionRows(before,after) {
  if(!(before instanceof Set) || !(after instanceof Set) ||
    before.size===0 || before.size>MAX_ROWS || after.size>MAX_ROWS) {
    throw new RangeError("Insufficient session-revocation evidence");
  }
  let disappeared=0,appeared=0;
  for(const id of before)if(!after.has(id))disappeared++;
  for(const id of after)if(!before.has(id))appeared++;

  // A single disappeared row with no concurrent new rows is evidence of
  // a real database deletion, not proof that a captured bearer cookie
  // has been replayed. Do not misrepresent this as a replay test.
  return Object.freeze({
    revocationObserved:disappeared===1 && appeared===0,
    reason:disappeared===1 && appeared===0
      ?"one-session-row-deleted"
      :disappeared===0 && appeared===0
        ?"no-session-row-deleted"
        :"inconclusive-concurrent-changes",
    beforeCount:before.size,
    afterCount:after.size,
  });
}

export const DOT_NEON_REVOCATION_READ_ONLY=true;
