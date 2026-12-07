package kr.ons
import jakarta.validation.Valid
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.*
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

@RestController
@RequestMapping("/api")
class ApiController(private val repository: StoreRepository, @Value("\${ons.allow-user-writes:false}") private val allowWrites: Boolean) {
 @GetMapping("/regions/{id}/stores") fun stores(@PathVariable id: String): List<StoreDto> {if(!id.matches(Regex("[0-9]{5,20}")))throw ResponseStatusException(HttpStatus.BAD_REQUEST);return repository.stores(id)}
 @GetMapping("/stores/{id}/reviews") fun reviews(@PathVariable id: UUID): List<ReviewDto> {requireStore(id);return repository.reviews(id)}
 @PostMapping("/stores/{id}/reviews") @ResponseStatus(HttpStatus.CREATED)
 fun review(@PathVariable id: UUID,@Valid @RequestBody input: ReviewInput): ReviewDto {requireWrite();requireStore(id);if(input.content.trim().length<5 || input.nickname.isBlank())throw ResponseStatusException(HttpStatus.BAD_REQUEST);return repository.addReview(id,input)}
 @PostMapping("/stores/{id}/requests") @ResponseStatus(HttpStatus.CREATED)
 fun request(@PathVariable id: UUID,@Valid @RequestBody input: RequestInput): RequestDto {requireWrite();requireStore(id);if(input.content.trim().length<5)throw ResponseStatusException(HttpStatus.BAD_REQUEST);return repository.request(id,input)}
 private fun requireStore(id: UUID) {if(!repository.exists(id))throw ResponseStatusException(HttpStatus.NOT_FOUND)}
 private fun requireWrite() {if(!allowWrites)throw ResponseStatusException(HttpStatus.FORBIDDEN,"Writes are disabled until authentication and moderation are configured")}
}
