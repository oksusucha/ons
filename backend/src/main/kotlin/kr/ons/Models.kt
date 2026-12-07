package kr.ons
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import java.time.Instant

data class StoreDto(val id: String, val regionId: String?, val name: String, val category: String, val address: String, val building: String?, val floor: String?, val unit: String?, val longitude: Double, val latitude: Double, val chainStatus: String, val operation: String, val brand: String?, val phone: String?, val hours: String?, val description: String, val source: String, val checkedAt: String?, val demo: Boolean = false)
data class ReviewDto(val id: String, val storeId: String, val nickname: String, val content: String, val createdAt: Instant)
data class ReviewInput(@field:NotBlank @field:Size(max = 30) val nickname: String, @field:NotBlank @field:Size(min = 5, max = 2000) val content: String)
data class RequestInput(@field:Pattern(regexp = "correction|closed|classification") val kind: String, @field:NotBlank @field:Size(min = 5, max = 2000) val content: String)
data class RequestDto(val id: String, val storeId: String, val kind: String, val content: String, val createdAt: Instant, val status: String = "pending")
