package com.inger.geriatria.maltrato.config;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jose.proc.SingleKeyJWSKeySelector;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.File;
import java.nio.file.Files;
import java.security.KeyFactory;
import java.security.interfaces.ECPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    @Value("${app.jwt.public-key-path:/run/secrets/public/jwt_public.pem}")
    private String publicKeyPath;

    @Value("${app.jwt.issuer:tests-geriatricos-auth}")
    private String expectedIssuer;

    @Value("${app.jwt.audience:tests-geriatricos-api}")
    private String expectedAudience;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(headers -> headers
                        .frameOptions(frame -> frame.deny())
                        .contentTypeOptions(content -> {})
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(jwt -> jwt
                        .decoder(jwtDecoder())
                        .jwtAuthenticationConverter(jwtAuthenticationConverter())
                ));

        return http.build();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter defaultAuthoritiesConverter = new JwtGrantedAuthoritiesConverter();

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            Collection<GrantedAuthority> authorities = new ArrayList<>(defaultAuthoritiesConverter.convert(jwt));

            Object rolesClaim = jwt.getClaims().get("roles");
            if (rolesClaim instanceof List<?> list) {
                for (Object r : list) {
                    if (r != null) {
                        String role = r.toString().toUpperCase();
                        authorities.add(new SimpleGrantedAuthority(role.startsWith("ROLE_") ? role : "ROLE_" + role));
                    }
                }
            } else if (rolesClaim instanceof String str) {
                for (String r : str.split("[,\\s]+")) {
                    if (!r.isBlank()) {
                        String role = r.toUpperCase();
                        authorities.add(new SimpleGrantedAuthority(role.startsWith("ROLE_") ? role : "ROLE_" + role));
                    }
                }
            }

            String singleRole = jwt.getClaimAsString("role");
            if (singleRole != null && !singleRole.isBlank()) {
                String role = singleRole.toUpperCase();
                authorities.add(new SimpleGrantedAuthority(role.startsWith("ROLE_") ? role : "ROLE_" + role));
            }

            // Inferencia de roles por prefijo de identidad del sujeto
            String subject = jwt.getSubject();
            if (subject != null && subject.toUpperCase().startsWith("G-")) {
                authorities.add(new SimpleGrantedAuthority("ROLE_GERIATRA"));
            } else if (subject != null && subject.toUpperCase().startsWith("P-")) {
                authorities.add(new SimpleGrantedAuthority("ROLE_PACIENTE"));
            }

            return authorities;
        });

        return converter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        try {
            File keyFile = new File(publicKeyPath);
            if (!keyFile.exists()) {
                keyFile = new File("../tests-geriatricos-microservicios/backend/secrets/public/jwt_public.pem");
            }
            if (!keyFile.exists()) {
                keyFile = new File("../../tests-geriatricos-microservicios/backend/secrets/public/jwt_public.pem");
            }
            if (!keyFile.exists()) {
                keyFile = new File("../../../tests-geriatricos-microservicios/backend/secrets/public/jwt_public.pem");
            }
            if (!keyFile.exists()) {
                keyFile = new File("../../../../tests-geriatricos-microservicios/backend/secrets/public/jwt_public.pem");
            }

            if (keyFile.exists()) {
                String pem = Files.readString(keyFile.toPath())
                        .replace("-----BEGIN PUBLIC KEY-----", "")
                        .replace("-----END PUBLIC KEY-----", "")
                        .replaceAll("\\s+", "");

                byte[] decoded = Base64.getDecoder().decode(pem);
                KeyFactory keyFactory = KeyFactory.getInstance("EC");
                X509EncodedKeySpec keySpec = new X509EncodedKeySpec(decoded);
                ECPublicKey publicKey = (ECPublicKey) keyFactory.generatePublic(keySpec);

                DefaultJWTProcessor<SecurityContext> jwtProcessor = new DefaultJWTProcessor<>();
                SingleKeyJWSKeySelector<SecurityContext> keySelector =
                        new SingleKeyJWSKeySelector<>(JWSAlgorithm.ES256, publicKey);
                jwtProcessor.setJWSKeySelector(keySelector);

                NimbusJwtDecoder decoder = new NimbusJwtDecoder(jwtProcessor);

                OAuth2TokenValidator<Jwt> withIssuer = JwtValidators.createDefaultWithIssuer(expectedIssuer);
                OAuth2TokenValidator<Jwt> withAudience = new JwtClaimValidator<List<String>>(
                        JwtClaimNames.AUD,
                        aud -> aud != null && aud.contains(expectedAudience)
                );
                decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(withIssuer, withAudience));
                return decoder;
            }
        } catch (Exception e) {
            // Permite el arranque en entornos de testing unitario sin archivo de claves
        }

        return token -> {
            throw new BadJwtException("Validador de claves JWT no inicializado en entorno local");
        };
    }
}

