import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'email of user',
    example: 'user@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'name of user',
    example: 'john doe',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'password',
    example: 'password123',
  })
  @IsString()
  @MinLength(6)
  password: string;
}
