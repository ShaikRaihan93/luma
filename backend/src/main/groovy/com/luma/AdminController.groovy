package com.luma

import jakarta.servlet.http.HttpServletRequest
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping('/api/admin')
class AdminController {
    private final AdminService service
    AdminController(AdminService service) { this.service = service }

    static class Credentials {
        @NotBlank @Size(max = 128) String password
        @Size(max = 120) String username = 'owner'
    }

    @PostMapping('/session')
    Map login(@Valid @RequestBody Credentials credentials, HttpServletRequest request) {
        service.login(credentials.password, request.remoteAddr, credentials.username)
    }

    @PostMapping('/accounts')
    Map add(@RequestHeader(value='Authorization',required=false) String auth,@Valid @RequestBody Credentials credentials,HttpServletRequest request) {
        service.accounts.addAdmin(auth,credentials.username,credentials.password,request.remoteAddr)
    }
    @GetMapping('/audit')
    List audit(@RequestHeader(value='Authorization',required=false) String auth) {
        service.authenticate(auth)
        service.db.queryForList('SELECT username,action,client_address,occurred_at FROM admin_audit ORDER BY occurred_at DESC LIMIT 100')
    }
    @DeleteMapping('/session')
    Map logout(@RequestHeader(value = 'Authorization', required = false) String authorization) {
        service.logout(authorization)
        [signedOut: true]
    }

    @GetMapping('/analytics')
    Map analytics(@RequestHeader(value = 'Authorization', required = false) String authorization) {
        service.authenticate(authorization)
        service.analytics()
    }

    @GetMapping('/users')
    Map users(@RequestHeader(value = 'Authorization', required = false) String authorization,
              @RequestParam(value = 'q', defaultValue = '') String query,
              @RequestParam(value = 'page', defaultValue = '0') int page) {
        service.authenticate(authorization)
        service.users(query, page)
    }
}
