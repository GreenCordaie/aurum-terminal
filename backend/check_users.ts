import 'dotenv/config'
import { db } from './src/db'
import { users } from './src/db/schema'

async function checkUsers() {
    try {
        const allUsers = await db.select().from(users)
        console.log('Users in DB:', allUsers.map(u => ({ id: u.id, username: u.username, role: u.role, isActive: u.isActive })))
    } catch (err) {
        console.error('Error fetching users:', err)
    } finally {
        process.exit()
    }
}

checkUsers()
