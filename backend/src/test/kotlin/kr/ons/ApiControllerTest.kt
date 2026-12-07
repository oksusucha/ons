package kr.ons
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.Assertions.*
import org.mockito.Mockito.*
import org.springframework.web.server.ResponseStatusException
import java.util.UUID
class ApiControllerTest {
 private val repository=mock(StoreRepository::class.java)
 @Test fun `writes disabled by default guard`() {
  val controller=ApiController(repository,false)
  assertEquals(403,assertThrows(ResponseStatusException::class.java){controller.review(UUID.randomUUID(),ReviewInput("이웃","충분한 리뷰 내용"))}.statusCode.value())
  verifyNoInteractions(repository)
 }
 @Test fun `unknown store returns not found`() {
  val id=UUID.randomUUID();`when`(repository.exists(id)).thenReturn(false)
  assertEquals(404,assertThrows(ResponseStatusException::class.java){ApiController(repository,true).reviews(id)}.statusCode.value())
 }
}
