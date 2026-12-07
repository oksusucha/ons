package kr.ons

import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.*
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@EnabledIfEnvironmentVariable(named = "ONS_DB_TEST", matches = "true")
@SpringBootTest(properties = ["ons.allow-user-writes=true"])
@AutoConfigureMockMvc
@Transactional
class DatabaseApiTest {
 @Autowired lateinit var mvc: MockMvc
 @Autowired lateinit var jdbc: JdbcTemplate
 private lateinit var id: UUID
 @BeforeEach fun seed() {
  id = UUID.randomUUID()
  jdbc.update("INSERT INTO stores(id,region_id,name,category,address,location) VALUES(?, '4128157600', '통합테스트 점포', '한식', '예시주소', ST_SetSRID(ST_MakePoint(126.91,37.65),4326))",id)
 }
 @Test fun `reads geography with explicit unknown classification`() {
  mvc.perform(get("/api/regions/4128157600/stores"))
   .andExpect(status().isOk)
   .andExpect(jsonPath("$[0].longitude").value(126.91))
   .andExpect(jsonPath("$[0].chainStatus").value("unknown"))
   .andExpect(jsonPath("$[0].operation").value("unknown"))
 }
 @Test fun `review persists and is listed`() {
  mvc.perform(post("/api/stores/$id/reviews").contentType(MediaType.APPLICATION_JSON).content("""{"nickname":"이웃","content":"직접 방문한 이야기입니다."}"""))
   .andExpect(status().isCreated).andExpect(jsonPath("$.storeId").value(id.toString()))
  mvc.perform(get("/api/stores/$id/reviews")).andExpect(status().isOk).andExpect(jsonPath("$[0].nickname").value("이웃"))
 }
 @Test fun `request stays pending and does not mutate store`() {
  mvc.perform(post("/api/stores/$id/requests").contentType(MediaType.APPLICATION_JSON).content("""{"kind":"closed","content":"폐업 정보를 검토해주세요."}"""))
   .andExpect(status().isCreated).andExpect(jsonPath("$.status").value("pending"))
  mvc.perform(get("/api/regions/4128157600/stores")).andExpect(jsonPath("$[0].id").value(id.toString()))
 }
 @Test fun `invalid request and short review are rejected`() {
  mvc.perform(post("/api/stores/$id/requests").contentType(MediaType.APPLICATION_JSON).content("""{"kind":"invalid","content":"잘못된 유형을 전달합니다."}"""))
   .andExpect(status().isBadRequest)
  mvc.perform(post("/api/stores/$id/reviews").contentType(MediaType.APPLICATION_JSON).content("""{"nickname":"이웃","content":"짧음"}"""))
   .andExpect(status().isBadRequest)
 }
}
