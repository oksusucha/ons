package kr.ons
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
class StoreRepository(private val jdbc: JdbcTemplate) {
 fun stores(regionId: String): List<StoreDto> = jdbc.query("""
 SELECT *, ST_X(location) AS longitude, ST_Y(location) AS latitude FROM stores
 WHERE region_id = ? AND active ORDER BY (chain_status='independent') DESC, name LIMIT 5000
 """.trimIndent(), { r, _ -> StoreDto(r.getString("id"),r.getString("region_id"),r.getString("name"),r.getString("category"),r.getString("address"),r.getString("building"),r.getString("floor"),r.getString("unit"),r.getDouble("longitude"),r.getDouble("latitude"),r.getString("chain_status"),r.getString("operation"),r.getString("brand"),r.getString("phone"),r.getString("hours"),r.getString("description"),r.getString("source"),r.getString("checked_at")) }, regionId)
 fun exists(id: UUID): Boolean = jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM stores WHERE id=? AND active)", Boolean::class.java, id) == true
 fun reviews(id: UUID): List<ReviewDto> = jdbc.query("SELECT * FROM reviews WHERE store_id=? AND status='published' ORDER BY created_at DESC LIMIT 100", {r,_->ReviewDto(r.getString("id"),r.getString("store_id"),r.getString("nickname"),r.getString("content"),r.getTimestamp("created_at").toInstant())},id)
 fun addReview(id: UUID, input: ReviewInput): ReviewDto {val uuid=UUID.randomUUID();return jdbc.queryForObject("INSERT INTO reviews(id,store_id,nickname,content) VALUES(?,?,?,?) RETURNING *",{r,_->ReviewDto(r.getString("id"),r.getString("store_id"),r.getString("nickname"),r.getString("content"),r.getTimestamp("created_at").toInstant())},uuid,id,input.nickname.trim(),input.content.trim())!!}
 fun request(id: UUID,input: RequestInput): RequestDto {return jdbc.queryForObject("INSERT INTO change_requests(id,store_id,kind,content) VALUES(?,?,?,?) RETURNING *",{r,_->RequestDto(r.getString("id"),r.getString("store_id"),r.getString("kind"),r.getString("content"),r.getTimestamp("created_at").toInstant())},UUID.randomUUID(),id,input.kind,input.content.trim())!!}
}
