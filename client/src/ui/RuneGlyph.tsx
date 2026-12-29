import type { Rune } from "../../../shared/runes.js"

// The same symbols identify a choice on the tree, in its slot and in combat.
const mini = {
  arcane: (
    <>
      <path fillRule="evenodd" d="M32 3 55 12V29Q54 49 32 61 10 49 9 29V12ZM32 9 14 16V29Q16 45 32 55 48 45 50 29V16Z" />
      <path opacity=".36" d="M32 10 49 17V29Q47 44 32 54Z" />
      <path d="m32 14 4 12 10 4-10 4-4 13-4-13-10-4 10-4z" />
      <path fill="#fffbde" d="m32 22 2 6 5 2-5 2-2 6-2-6-5-2 5-2z" />
    </>
  ),
  behemoth: (
    <>
      <path d="M32 55 13 37H25L29 30 35 43 41 34H54ZM9 32C-4 14 18 0 32 17 46 0 68 14 57 29H38L36 33 30 19 22 32Z" />
      <path fill="#fffde7" opacity=".75" d="M9 23Q12 11 23 15L17 18 14 24ZM39 17Q49 9 55 19L48 16Z" />
    </>
  ),
  jester: (
    <>
      <path fillRule="evenodd" d="M31 3 57 19 52 47 24 60 4 41 8 15ZM15 16 33 28 50 19 31 9ZM10 39 23 52 29 32 12 21ZM34 33 29 52 47 43 51 25Z" />
      <path d="M22 17 31 13 40 18 32 23ZM15 26 19 29 18 34 14 31ZM21 37 25 40 23 45 20 42ZM41 35 46 31 45 37 40 41ZM34 43 38 40 37 45 33 47Z" />
      <path fill="#fffde7" d="M52 2 54 7 60 9 54 11 52 16 50 11 44 9 50 7Z" />
    </>
  ),
  sharpshooter: (
    <>
      <path d="M9 41H31L53 12 60 9Q56 24 43 35H50Q42 44 31 46H38Q32 53 10 54L5 49H26L29 46H12Z" />
      <path opacity=".65" d="M5 32H27L44 9 51 6 29 37H10ZM3 24H22L29 15 24 28H7Z" />
      <path fill="#fffade" d="M30 43 57 14 43 33Z" />
    </>
  ),
  brute: (
    <>
      <path d="M8 17H28L43 32 28 47H8L25 32Z" opacity=".52" />
      <path d="M25 7H36L61 32 36 57H25L50 32Z" />
      <path fill="#fffde7" d="M23 22H29L39 32 29 42H23L33 32Z" />
      <path d="M2 29H17L20 32 17 35H2L9 32Z" />
    </>
  ),
}

const major = {
  arcane: (
    <>
      <path d="M36 2 12 35 29 34 23 62 53 24 35 26 45 2Z" />
      <path fill="#fffde7" d="M36 9 20 31 34 29 29 48 44 29 30 31Z" />
      <path opacity=".68" d="M8 32Q6 12 27 9L23 15Q14 16 8 32ZM56 31Q57 51 36 55L41 49Q50 48 56 31Z" />
      <path d="m10 37 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm43-27 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
    </>
  ),
  behemoth: (
    <>
      <path d="M4 9 18 20 14 30 4 24ZM60 9 46 20 50 30 60 24ZM20 16 32 4 44 16 40 22H24ZM18 24 30 27 32 36 34 27 46 24 53 41 45 51 40 40 32 43 24 40 19 51 11 41Z" />
      <path d="M24 45 32 48 40 45 42 54 32 60 22 54Z" opacity=".78" />
      <path fill="#0b2631" d="M17 28 29 33 28 37 20 35ZM47 28 35 33 36 37 44 35Z" />
      <path fill="#fffde7" d="M19 30 28 34 23 34ZM45 30 36 34 41 34ZM32 9 38 16 32 20 26 16Z" />
    </>
  ),
  jester: (
    <>
      <path d="M12 30Q12 19 4 12 19 10 25 20L32 3 39 20Q45 10 60 12 52 19 52 30L40 26 32 32 24 26Z" />
      <path d="M12 34 24 30 32 36 40 30 52 34 48 47 32 59 16 47ZM17 35 21 41 29 40ZM47 35 43 41 35 40ZM21 44Q32 60 43 44 32 50 21 44Z" fillRule="evenodd" />
      <path fill="#fffce4" d="M32 12 36 21 32 26 28 21Z" />
      <circle cx="5" cy="25" r="3" />
      <circle cx="59" cy="25" r="3" />
    </>
  ),
  sharpshooter: (
    <>
      <path fill="none" stroke="currentColor" strokeWidth="3" d="M27 10A22 22 0 0 0 10 37M37 54A22 22 0 0 0 54 27M12 52 48 16" />
      <path d="M60 4 52 27 47 19 26 40 24 37 45 16 37 11ZM11 40 20 38 9 49ZM24 44 22 53 13 55ZM5 53 9 52 12 55 11 59 4 60ZM27 4H32V20H27ZM44 32H60V37H44Z" />
      <path fill="#fffde7" d="M56 8 48 16 43 12Z" />
      <path d="M9 20 25 28 28 31 18 29ZM44 55 36 39 33 36 35 46Z" opacity=".8" />
    </>
  ),
  brute: (
    <>
      <path d="M6 3 23 11 43 37 38 42 12 21ZM22 39 27 44 10 60 5 55ZM58 3 41 11 33 21 40 29 52 21ZM43 42 59 55 54 60 38 44Z" />
      <path fill="#fffde7" d="M9 8 21 14 40 37ZM55 8 43 14 35 22 37 25Z" />
      <path d="M26 48 48 26 52 30 30 52ZM13 30 17 26 25 34 21 38Z" />
    </>
  ),
}

export function RuneGlyph({ path, superRune = false }: { path: Rune; superRune?: boolean }) {
  return (
    <svg aria-hidden="true" className="rune-glyph" viewBox="0 0 64 64" fill="currentColor">
      {superRune ? major[path] : mini[path]}
    </svg>
  )
}
